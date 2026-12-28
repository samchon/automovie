import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IImplicitRegionIndex } from "../implicit-surface/IImplicitRegionIndex";
import { carryFittedContact } from "../implicit-surface/carryFittedContact";
import { prepareImplicitRegionIndex } from "../implicit-surface/prepareImplicitRegionIndex";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import type { ITargetShare } from "../rig-pose/ITargetShare";
import { linkBones } from "../rig-pose/linkBones";
import { listTargetShares } from "../rig-pose/listTargetShares";
import { prepareRigNumbers } from "../rig-pose/prepareRigNumbers";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { prepareShapeWeights } from "../rig-pose/prepareShapeWeights";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISkinRequest } from "./ISkinRequest";
import type { ISkinSolver } from "./ISkinSolver";
import { addSkinScaleTargets } from "./addSkinScaleTargets";
import { listSkinReach } from "./listSkinReach";
import { prepareSkinSolver } from "./prepareSkinSolver";
import { roundSolvedSkin } from "./roundSolvedSkin";

/**
 * Prepare the skins of a model that have correctives, contacts or a strain.
 *
 * Each call prepares anew, so whoever solves a model more than once holds the answer. A skin is
 * prepared at its first solve. The surface of a pose follows from the pose alone, in any order
 * of calls.
 *
 * @param before The skins of the model of which this one is an edited shape with the same
 *   topology. They give the reach of the correctives and the fitted regions of the contacts, so
 *   that nothing is fitted anew.
 */
export function prepareModelSkins(
  { rig, parts, outputs = [] }: Model,
  before?: IModelSkins,
): IModelSkins {
  const asking = parts.flatMap((one) => {
    const part: IAutoMovieModelPart = addSkinScaleTargets(one, outputs);
    if (part.attachedBone !== null || part.geometry.type !== "mesh") return [];
    const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
    const { skin, contact } = mesh;
    // A skin over the rigid parts of its model follows no link.
    if (skin === null || skin.binds) return [];
    return contact || skin.strain || skin.correctives ? [{ part: part.id, mesh }] : [];
  });
  if (!rig)
    return { poser: null, skins: [], lost: asking.map(({ part }) => part), solve: () => [] };

  const poser: IRigPoser = prepareRigPoser(rig);
  const numberOf = prepareRigNumbers(poser.rig.coordinates);
  const rest: readonly IAutoMovieResolvedBone[] = linkBones(
    poser.rig,
    poser.rest.frames,
  );
  const links: ReadonlySet<string> = new Set(rest.map(({ bone }) => bone));
  const isWhole = ({ mesh }: { readonly mesh: IAutoMovieMesh }): boolean =>
    [...mesh.skin!.joints, ...(mesh.contact?.carriers ?? [])].every((id) =>
      links.has(id),
    );
  const priorByPart: Map<string, IModelSkin> | undefined = before
    ? new Map(before.skins.map((one) => [one.part, one]))
    : undefined;
  let readingJointById: Map<string, string> | undefined;
  let coordIndicesByJoint: Map<string, number[]> | undefined;
  const skins: readonly IModelSkin[] = asking
    .filter(isWhole)
    .map(({ part, mesh }) => makeSkin(part, mesh, priorByPart?.get(part)));
  return {
    poser,
    skins,
    lost: asking.filter((one) => !isWhole(one)).map(({ part }) => part),
    solve: (posed) =>
      skins.map(
        ({ part, reach, solve, shade }): IAutoMovieSkinTrack => ({
          part,
          reach,
          keys: [{ second: 0, surface: shade(posed, solve(posed)) }],
        }),
      ),
  };

  function makeSkin(
    part: string,
    mesh: IAutoMovieMesh,
    first?: IModelSkin,
  ): IModelSkin {
    const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
    const weigh = prepareShapeWeights(targets, poser, outputs);
    const shares: readonly (readonly ITargetShare[])[] = listTargetShares(
      targets.map(({ name }) => name),
      poser.rig,
      outputs,
    );
    const reach: Int32Array = first?.reach ?? listSkinReach(mesh);
    let fitted: IFittedContact | null | undefined = first?.fitted;
    let solver: ISkinSolver | undefined;
    let reads: readonly number[] | undefined;
    const skin: IModelSkin = {
      part,
      mesh,
      rest,
      reach,
      get fitted(): IFittedContact | null {
        return (fitted ??= mesh.contact ? fitOf(mesh.contact, mesh) : null);
      },
      get reads(): readonly number[] {
        return (reads ??= listReads(targets, shares));
      },
      solve: (posed, weights) => solverOf().solve(requestOf(posed, weights)),
      draw: (posed, weights) => {
        const request: ISkinRequest = requestOf(posed, weights);
        return solverOf().light(request, solverOf().solve(request));
      },
      shade: (posed, solved) =>
        roundSolvedSkin(solverOf().light(requestOf(posed), solved)),
    };
    return skin;

    function requestOf(
      posed: IPosedRig,
      resolved: readonly number[] = weigh(posed),
    ): ISkinRequest {
      return {
        bones: linkBones(poser.rig, posed.frames),
        // The strain fits the shape that the joints drive, and the other targets lie on it.
        driven: resolved.map((weight, index) => targets[index]!.weight ? weight : undefined),
        resolved,
      };
    }

    function solverOf(): ISkinSolver {
      if (solver) return solver;
      const from: IFittedContact | null = skin.fitted;
      if (from === null)
        return (solver =
        prepareSkinSolver({ mesh, rest, reach }));
      const { contact, index } = first
        ? carryFittedContact(from, { mesh, rest })
        : from;
      return (solver =
        prepareSkinSolver({ mesh: { ...mesh, contact }, rest, reach, index }));
    }
  }

  function fitOf(
    contact: IFittedContact["contact"],
    mesh: IAutoMovieMesh,
  ): IFittedContact {
    const index: IImplicitRegionIndex = prepareImplicitRegionIndex({
      regions: contact.regions,
      restPositions: mesh.positions,
      vertexRegions: contact.vertexRegions,
      indices: mesh.indices,
      restNormals: mesh.normals,
    });
    return { contact, positions: mesh.positions, rest, index };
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
        const number: number = numberOf(coordinate);
        if (number >= 0) {
          found.add(number);
          continue;
        }
        if (readingJointById === undefined) {
          readingJointById = new Map();
          for (const reading of rig!.readings ?? []) {
            const id: string = reading.id;
            if (!readingJointById.has(id)) readingJointById.set(id, reading.joint);
          }
          coordIndicesByJoint = new Map();
          for (let own: number = 0; own < coordinates.length; ++own) {
            const owner: string = coordinates[own]!.of;
            let list: number[] | undefined = coordIndicesByJoint.get(owner);
            if (!list) coordIndicesByJoint.set(owner, list = []);
            list.push(own);
          }
        }
        const joint: string | undefined = readingJointById.get(coordinate.of);
        if (joint !== undefined)
          for (const own of coordIndicesByJoint!.get(joint) ?? []) found.add(own);
      }
    });
    return [...found];
  }
}

type Model = Pick<IAutoMovieModel, "rig" | "parts" | "outputs">;
