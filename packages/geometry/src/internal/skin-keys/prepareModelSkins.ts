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
import { prepareRegionOverlaps } from "../implicit-surface/prepareRegionOverlaps";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigDependency } from "../rig-pose/IRigDependency";
import type { ITargetShare } from "../rig-pose/ITargetShare";
import { linkBones } from "../rig-pose/linkBones";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { prepareSharedWeights } from "../rig-pose/prepareSharedWeights";
import { prepareTargetShares } from "../rig-pose/prepareTargetShares";
import { prepareFoldOffsets } from "../skinning/prepareFoldOffsets";
import { prepareSkinFoldGains } from "../skinning/prepareSkinFoldGains";
import { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import { prepareSkinStrain } from "../skinning/prepareSkinStrain";
import { resolveSmoothVertices } from "../skinning/resolveSmoothVertices";
import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import type { IPreparedSkin } from "./IPreparedSkin";
import type { ISkinRequest } from "./ISkinRequest";
import type { ISkinSolver } from "./ISkinSolver";
import { listSkinReach } from "./listSkinReach";
import { nameSkinLinks } from "./nameSkinLinks";
import { prepareSkinSolver } from "./prepareSkinSolver";
import { roundSolvedSkin } from "./roundSolvedSkin";
import { solveSkinTracks } from "./solveSkinTracks";
import { prepareScaleTargets } from "./prepareScaleTargets";

/**
 * Prepare the skins of a model that have correctives, contacts or a strain.
 *
 * Each call prepares anew, so whoever solves a model more than once holds the answer. A skin is
 * prepared at its first solve. The surface of a pose follows from the pose alone, in any order
 * of calls.
 *
 * @param before The skins of the model of which this one is an edited shape with the same
 *   topology, whose normals leave every face on the side that it had. They give the fitted regions
 *   of the contacts, so only changed regions need a new fit, and whatever reads none of the edited arrays:
 *   the reach, the folds, the strain and the normals of the correctives. An edited array has to be
 *   a new one.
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
    nameSkinLinks(mesh).every((id) => links.has(id));
  const priorByPart: Map<string, IModelSkin> | undefined = before
    ? new Map(before.skins.map((one) => [one.part, one]))
    : undefined;
  let readingJointById: Map<string, string> | undefined;
  let coordIndicesByJoint: Map<string, number[]> | undefined;
  let linkByName: ReadonlyMap<string, number> | undefined;
  let childByJoint: ReadonlyMap<string, string> | undefined;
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
    binding: {
      source: { rig, outputs }, poser, rest,
      dependencies: (mesh, shares) => listDependencies(mesh, mesh.targets ?? [], shares),
    },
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
    // No target enters the strain, the folds or the normals, so an edit of the targets or of the
    // outputs that scale the skin leaves them. Moved links leave the strain.
    const earlier: IPreparedSkin | undefined = first?.prepared;
    const kept: IPreparedSkin | undefined = first?.rest === rest ? earlier : undefined;
    const sameBody: boolean = old !== undefined && old.positions === mesh.positions &&
      old.indices === mesh.indices && old.physicalVertices === mesh.physicalVertices &&
      old.skin === mesh.skin;
    const prepared: IPreparedSkin = {
      strain: (sameBody ? earlier?.strain : undefined) ??
        prepareOnce(() => prepareSkinStrain(mesh)),
      folds: (sameBody ? kept?.folds : undefined) ??
        prepareOnce(() => prepareFoldOffsets(mesh, rest)),
      // The same points and faces under the same list of moved vertices keep the reach.
      normals: (sameBody && samePoints ? kept?.normals : undefined) ??
        prepareOnce(() => prepareSkinNormals(mesh, reach, rest, smooth)),
      contact: (carry && samePoints ? kept?.contact : undefined) ??
        prepareOnce(() => {
          const from: IFittedContact | null = skin.fitted;
          return from && carry ? carryFittedContact(from, { mesh, rest }) : from;
        }),
      solver: (old === mesh ? kept?.solver : undefined) ??
        prepareOnce(() => {
          const at = prepared.contact();
          return prepareSkinSolver(at === null
            ? { mesh, rest, reach, smooth, parts: prepared }
            : { mesh: { ...mesh, contact: at.contact }, rest, reach, smooth, index: at.index, parts: prepared });
        }),
    };
    let fitted: IFittedContact | null | undefined;
    let reads: readonly number[] | undefined;
    let depends: IRigDependency | undefined;
    const skin: IModelSkin = {
      part,
      mesh,
      source,
      prepared,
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
      get depends(): IRigDependency {
        return (depends ??= listDependencies(mesh, targets, shares));
      },
      signals: prepareSignals(),
      solve: (posed, weights, bones) => prepared.solver().solve(requestOf(posed, weights, bones)),
      draw: (posed, weights) => {
        const request: ISkinRequest = requestOf(posed, weights);
        const solver: ISkinSolver = prepared.solver();
        return solver.light(request, solver.solve(request));
      },
      shade: (posed, solved, bones) => roundSolvedSkin(solved.offsets === null
        ? solved
        : prepared.solver().light({ bones: bones ?? linkBones(poser.rig, posed.frames) }, solved)),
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

    function prepareSignals(): IModelSkin["signals"] {
      const folds = mesh.skin?.correctives?.folds ?? [];
      const pairs = mesh.contact?.pairs ?? [];
      const driven: readonly number[] = targets.flatMap(({ weight }, index) => weight ? [index] : []);
      const links: number = folds.length + pairs.length;
      if (links + driven.length === 0) return undefined;
      let readGains: ReturnType<typeof prepareSkinFoldGains> | undefined;
      let readOverlaps: ReturnType<typeof prepareRegionOverlaps> | undefined;
      return (posed) => {
        const signals: Float64Array = new Float64Array(links + driven.length);
        if (links > 0) {
          const bones: readonly IAutoMovieResolvedBone[] = linkBones(poser.rig, posed.frames);
          (readGains ??= prepareSkinFoldGains(folds, rest))(bones, signals);
          if (pairs.length > 0)
            (readOverlaps ??= prepareRegionOverlaps(prepared.contact()!.contact, rest))(
              bones, signals.subarray(folds.length, links),
            );
        }
        if (driven.length > 0) {
          const weights: readonly number[] = weigh(posed);
          for (const [slot, target] of driven.entries()) signals[links + slot] = weights[target]!;
        }
        return signals;
      };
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
    return { contact, positions: mesh.positions, normals: mesh.normals, rest, index };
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
        if (coordIndicesByJoint === undefined) {
          coordIndicesByJoint = new Map();
          for (let own: number = 0; own < coordinates.length; ++own) {
            const owner: string = coordinates[own]!.of;
            let list: number[] | undefined = coordIndicesByJoint.get(owner);
            if (!list) coordIndicesByJoint.set(owner, list = []);
            list.push(own);
          }
        }
        const joint: string | undefined = jointOfReading(coordinate.of);
        if (joint !== undefined)
          for (const own of coordIndicesByJoint.get(joint) ?? []) found.add(own);
      }
    });
    return [...found];
  }

  /** The joint whose turn a reading takes, or `undefined` for a name that is no reading. */
  function jointOfReading(id: string): string | undefined {
    if (readingJointById === undefined) {
      readingJointById = new Map();
      for (const reading of rig!.readings ?? []) {
        const own: string = reading.id;
        if (!readingJointById.has(own)) readingJointById.set(own, reading.joint);
      }
    }
    return readingJointById.get(id);
  }

  /** Every frame that the solver, its light or a weight reads, and every value that a weight reads. */
  function listDependencies(
    mesh: IAutoMovieMesh,
    targets: readonly IAutoMovieMeshMorphTarget[],
    shares: readonly (readonly ITargetShare[])[],
  ): IRigDependency {
    const { rig: declared, links: placed } = poser.rig;
    linkByName ??= new Map(placed.map(({ id }, link) => [id, link]));
    const frames: Set<number> = new Set(nameSkinLinks(mesh).map((id) => linkByName!.get(id)!));
    // A joint takes the side of the link that it hangs on, and that one of the next.
    for (const id of mesh.skin!.joints)
      for (let link: number = linkByName.get(id)!; link >= 0; link = placed[link]!.parent)
        frames.add(link);
    const values: Set<number> = new Set();
    targets.forEach(({ weight }, index): void => {
      if (!weight) for (const { channel } of shares[index]!) values.add(channel);
      else for (const { coordinate } of weight.factors) {
        const number: number = numberOf(coordinate);
        if (number >= 0) {
          values.add(number);
          continue;
        }
        const joint: string | undefined = jointOfReading(coordinate.of);
        if (joint === undefined) continue;
        // The poser reads the first joint of that name, off its link and the one that carries it.
        childByJoint ??= new Map([...declared.joints ?? []].reverse().map(({ id, child }) => [id, child]));
        const child: number | undefined = linkByName!.get(childByJoint.get(joint) ?? "");
        if (child === undefined) continue;
        frames.add(child);
        if (placed[child]!.parent >= 0) frames.add(placed[child]!.parent);
      }
    });
    const rising = (numbers: ReadonlySet<number>): readonly number[] =>
      [...numbers].sort((a, b) => a - b);
    return { links: rising(frames), coordinates: rising(values) };
  }
}

type Model = Pick<IAutoMovieModel, "rig" | "parts" | "outputs">;

/** Prepare at the first call and keep the answer. A call that throws keeps nothing. */
function prepareOnce<Value>(prepare: () => Value): () => Value {
  let made: { readonly value: Value } | undefined;
  return () => (made ??= { value: prepare() }).value;
}
