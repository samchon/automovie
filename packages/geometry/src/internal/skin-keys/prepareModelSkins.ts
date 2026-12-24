import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import { deriveAreaWeightedNormals32 } from "../primitive-meshing/deriveAreaWeightedNormals32";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import type { ITargetShare } from "../rig-pose/ITargetShare";
import { findRigNumber } from "../rig-pose/findRigNumber";
import { linkBones } from "../rig-pose/linkBones";
import { listTargetShares } from "../rig-pose/listTargetShares";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { prepareShapeWeights } from "../rig-pose/prepareShapeWeights";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinKeySolver } from "./ISkinKeySolver";
import { addSkinScaleTargets } from "./addSkinScaleTargets";
import { listSkinReach } from "./listSkinReach";
import { prepareSkinKeySolver } from "./prepareSkinKeySolver";

type Model = Pick<IAutoMovieModel, "rig" | "parts" | "outputs">;

/** The skins of each model that was asked once. A compiled model never changes. */
const PREPARED: WeakMap<Model, IModelSkins> = new WeakMap();

/**
 * Prepare the skins of a model that have correctives, contacts or a strain.
 *
 * The preparation belongs to the model and is made once for it. A skin is prepared at its first
 * solve. The surface of a pose follows from the pose alone, in any order of calls.
 */
export function prepareModelSkins(model: Model): IModelSkins {
  const known: IModelSkins | undefined = PREPARED.get(model);
  if (known) return known;
  const made: IModelSkins = makeSkins(model);
  PREPARED.set(model, made);
  return made;
}

function makeSkins({ rig, parts, outputs = [] }: Model): IModelSkins {
  const asking = parts.flatMap((one) => {
    const part: IAutoMovieModelPart = addSkinScaleTargets(one, outputs);
    if (part.attachedBone !== null || part.geometry.type !== "mesh") return [];
    const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
    const { skin, contact } = mesh;
    // A skin over the rigid parts of its model follows no link.
    if (skin === null || skin.binds) return [];
    return contact || skin.strain || skin.correctives ? [{ part: part.id, mesh }] : [];
  });
  if (!rig) return { poser: null, skins: [], lost: asking.map(({ part }) => part), solve: () => [] };

  const poser: IRigPoser = prepareRigPoser(rig);
  const rest: readonly IAutoMovieResolvedBone[] = linkBones(poser.rig, poser.rest.frames);
  const links: ReadonlySet<string> = new Set(rest.map(({ bone }) => bone));
  const isWhole = ({ mesh }: { readonly mesh: IAutoMovieMesh }): boolean =>
    [...mesh.skin!.joints, ...(mesh.contact?.carriers ?? [])].every((id) => links.has(id));
  const skins: readonly IModelSkin[] = asking
    .filter(isWhole)
    .map(({ part, mesh }) => makeSkin(part, mesh));
  return {
    poser,
    skins,
    lost: asking.filter((one) => !isWhole(one)).map(({ part }) => part),
    solve: (posed) => skins.map(({ part, reach, solve, shade }): IAutoMovieSkinTrack => ({
      part,
      reach,
      keys: [{ second: 0, surface: shade(posed, solve(posed)) }],
    })),
  };

  function makeSkin(part: string, mesh: IAutoMovieMesh): IModelSkin {
    const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
    const weigh = prepareShapeWeights(targets, poser, outputs);
    const shares: readonly (readonly ITargetShare[])[] = listTargetShares(
      targets.map(({ name }) => name),
      poser.rig,
      outputs,
    );
    const reach: Int32Array = listSkinReach(mesh);
    let solver: ISkinKeySolver | undefined;
    const solverOf = (): ISkinKeySolver => (solver ??= prepareSkinKeySolver({
      mesh,
      rest,
      reach,
      shading: mesh.normals ?? deriveAreaWeightedNormals32(mesh.positions, mesh.indices),
      portable: true,
    }));
    const requestOf = (posed: IPosedRig): ISkinKeyRequest => {
      const weights: readonly number[] = weigh(posed);
      return {
        bones: linkBones(poser.rig, posed.frames),
        // The strain fits the shape that the joints drive, and the other targets lie on it.
        driven: weights.map((weight, index) => targets[index]!.weight ? weight : undefined),
        resolved: weights,
      };
    };
    return {
      part,
      mesh,
      rest,
      reach,
      reads: listReads(targets, shares),
      moves: listMoves(targets, shares),
      solve: (posed) => solverOf().solve(requestOf(posed)),
      shade: (posed, { offsets, ...surface }) => ({
        ...surface,
        shading: solverOf().shade(requestOf(posed), offsets),
      }),
    };
  }

  function listReads(
    targets: readonly IAutoMovieMeshMorphTarget[],
    shares: readonly (readonly ITargetShare[])[],
  ): readonly number[] {
    const { coordinates } = poser.rig;
    const found: Set<number> = new Set();
    targets.forEach(({ weight }, index): void => {
      if (!weight) for (const { channel } of shares[index]!) found.add(channel);
      else for (const { coordinate } of weight.factors) {
        const number: number = findRigNumber(coordinates, coordinate);
        const joint: string | undefined = number >= 0
          ? undefined
          : rig!.readings?.find(({ id }) => id === coordinate.of)?.joint;
        if (number >= 0) found.add(number);
        else coordinates.forEach(({ of }, own): void => {
          if (of === joint) found.add(own);
        });
      }
    });
    return [...found];
  }
}

function listMoves(
  targets: readonly IAutoMovieMeshMorphTarget[],
  shares: readonly (readonly ITargetShare[])[],
): ReadonlyMap<number, number> {
  const moves: Map<number, number> = new Map();
  targets.forEach(({ weight, positions }, index): void => {
    if (weight) return;
    let most: number = 0;
    for (let at: number = 0; at < positions.length; at += 3)
      most = Math.max(most, Math.hypot(positions[at]!, positions[at + 1]!, positions[at + 2]!));
    for (const { channel, factor } of shares[index]!)
      moves.set(channel, (moves.get(channel) ?? 0) + Math.abs(factor) * most);
  });
  return moves;
}
