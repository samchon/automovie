import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IImplicitRegionIndex } from "../implicit-surface/IImplicitRegionIndex";
import { carryFittedContact } from "../implicit-surface/carryFittedContact";
import { prepareImplicitRegionIndex } from "../implicit-surface/prepareImplicitRegionIndex";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { ITargetShare } from "../rig-pose/ITargetShare";
import { linkBones } from "../rig-pose/linkBones";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { prepareSharedWeights } from "../rig-pose/prepareSharedWeights";
import { prepareTargetShares } from "../rig-pose/prepareTargetShares";
import { resolveSmoothVertices } from "../skinning/resolveSmoothVertices";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { ISkinRequest } from "./ISkinRequest";
import type { ISkinSolver } from "./ISkinSolver";
import { listSkinReach } from "./listSkinReach";
import { prepareSkinSolver } from "./prepareSkinSolver";
import { roundSolvedSkin } from "./roundSolvedSkin";
import { solveSkinTracks } from "./solveSkinTracks";
import { prepareScaleTargets } from "./addSkinScaleTargets";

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
  { rig, parts, outputs }: Model,
  before?: IModelSkins,
): IModelSkins {
  const asking = parts.flatMap((part) => {
    if (part.attachedBone !== null || part.geometry.type !== "mesh") return [];
    const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
    const { skin, contact } = mesh;
    // A skin over the rigid parts of its model follows no link.
    if (skin === null || skin.binds) return [];
    return contact || skin.strain || skin.correctives ? [{ part: part.id, mesh, declared: part }] : [];
  });
  if (!rig)
    return { poser: null, skins: [], lost: asking.map(({ part }) => part), solve: () => [] };

  const binding = before?.binding;
  const retained = binding?.source.rig === rig ? binding : undefined;
  const poser = retained?.poser ?? prepareRigPoser(rig);
  const numberOf = poser.numberOf;
  const rest: readonly IAutoMovieResolvedBone[] = retained?.rest ?? linkBones(poser.rig, poser.rest.frames);
  const links: ReadonlySet<string> = new Set(rest.map(({ bone }) => bone));
  const isWhole = ({ mesh }: { readonly mesh: IAutoMovieMesh }): boolean =>
    mesh.skin!.joints.every((id) => links.has(id)) &&
    (mesh.contact?.carriers.every((id) => links.has(id)) ?? true) &&
    (mesh.skin!.correctives?.folds.every(({ swings }) =>
      swings.every(({ bone, parent }) => links.has(bone) && links.has(parent))) ?? true);
  const priorByPart: Map<string, IModelSkin> | undefined = before
    ? new Map(before.skins.map((one) => [one.part, one]))
    : undefined;
  let readingJointById: Map<string, string> | undefined;
  let coordIndicesByJoint: Map<string, number[]> | undefined;
  let scale: ReturnType<typeof prepareScaleTargets> | undefined;
  const lost: string[] = [];
  const skins: IModelSkin[] = [];
  let sharesOf: ReturnType<typeof prepareTargetShares> | undefined;
  for (const one of asking) {
    const { part, mesh } = one;
    if (!isWhole(one)) {
      lost.push(part);
      continue;
    }
    const prior = priorByPart?.get(part);
    if (retained && retained.source.outputs === outputs && prior?.source === mesh) {
      skins.push(prior);
      continue;
    }
    const { geometry } = (scale ??= prepareScaleTargets(outputs ?? []))(one.declared);
    skins.push(makeSkin(part, geometry.type === "mesh" ? geometry.mesh : mesh, mesh, prior));
  }
  return {
    poser,
    binding: { source: { rig, outputs }, poser, rest },
    skins,
    lost,
    solve: (posed) => skins.length
      ? solveSkinTracks(skins, posed, undefined, linkBones(poser.rig, posed.frames))
      : [],
  };

  function makeSkin(
    part: string,
    mesh: IAutoMovieMesh,
    source: IAutoMovieMesh,
    first?: IModelSkin,
  ): IModelSkin {
    const targets: readonly IAutoMovieMeshMorphTarget[] = mesh.targets ?? [];
    const shares: readonly (readonly ITargetShare[])[] = targets.some(({ weight }) => !weight)
      ? (sharesOf ??= prepareTargetShares(poser.rig, outputs ?? []))(targets.map(({ name }) => name))
      : [];
    const weigh = prepareSharedWeights(targets, poser.valueOf, shares);
    const old = first?.mesh;
    const samePoints = old && old.positions === mesh.positions && old.normals === mesh.normals &&
      old.physicalVertices === mesh.physicalVertices;
    const moved = mesh.skin?.correctives?.moved;
    const smooth = moved?.length
      ? (samePoints ? first?.smooth : undefined) ?? resolveSmoothVertices(mesh)
      : undefined;
    const reach = first && samePoints && old?.indices === mesh.indices &&
      old?.skin?.correctives?.moved === moved
      ? first.reach : listSkinReach(mesh, smooth);
    // Carry only the original field whose triangles, region assignment and
    // carrier identities still belong to this mesh. A new declaration owns
    // a fresh fit even when a part keeps its name.
    const carry = first && old && mesh.contact && old.contact === mesh.contact &&
      old.positions.length === mesh.positions.length && old.indices === mesh.indices;
    let fitted: IFittedContact | null | undefined;
    let solver: ISkinSolver | undefined;
    let reads: readonly number[] | undefined;
    const skin: IModelSkin = {
      part,
      mesh,
      source,
      weigh,
      rest,
      reach,
      smooth,
      get fitted(): IFittedContact | null {
        if (fitted === undefined)
          fitted = mesh.contact
            ? (carry ? first?.fitted : null) ?? fitOf(mesh.contact, mesh)
            : null;
        return fitted;
      },
      get reads(): readonly number[] {
        return (reads ??= listReads(targets, shares));
      },
      solve: (posed, weights, bones) => solverOf().solve(requestOf(posed, weights, bones)),
      draw: (posed, weights) => {
        const request: ISkinRequest = requestOf(posed, weights);
        return solverOf().light(request, solverOf().solve(request));
      },
      shade: (posed, solved, bones) => roundSolvedSkin(solved.offsets === null
        ? solved
        : solverOf().light({ bones: bones ?? linkBones(poser.rig, posed.frames) }, solved)),
    };
    return skin;

    function requestOf(
      posed: IPosedRig,
      resolved: readonly number[] = weigh(posed),
      bones = linkBones(poser.rig, posed.frames),
    ): ISkinRequest {
      return {
        bones,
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
        prepareSkinSolver({ mesh, rest, reach, smooth }));
      const { contact, index } = carry
        ? carryFittedContact(from, { mesh, rest })
        : from;
      return (solver =
        prepareSkinSolver({ mesh: { ...mesh, contact }, rest, reach, smooth, index }));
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
