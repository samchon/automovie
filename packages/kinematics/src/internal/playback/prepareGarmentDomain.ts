import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerScope,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { garmentWearerLeft } from "./garmentWearerLeft";
import { readGarmentLayer } from "./readGarmentLayer";
import { standGarmentWearer } from "./standGarmentWearer";

/**
 * Stand a fitted layer on the performer who wears it.
 *
 * The cloth lies where the dressing fitted it, about the wearer in the dressing's
 * stance. The performer takes the same stance at its place of step zero, and the band's
 * joint and the direction between the hips carry the cloth over from the skin's frame.
 * The motion of the cloth leads the body to its entry pose afterwards.
 */
export function prepareGarmentDomain(
  model: Pick<IAutoMovieCompilerModel, "product">,
  reader: IAutoMoviePerformanceReader,
  subject: string,
  wearer: string,
  fit: IAutoMovieMotionGarmentFit,
  path: (string | number)[],
  scope?: IAutoMovieCompilerScope["scope"],
  initial?: ReturnType<IAutoMoviePerformanceReader["read"]>,
): IAutoMovieResult<IAutoMovieMotionIndexedCloth, IAutoMovieCompilerFinding, null> {
  const { band } = fit;
  if (band.depth !== undefined && band.depth < 0) return motionFailure("motion.soft", "range", band.depth,
    "a nonnegative depth in metres", "The attachment band extends above its origin.", [...path, "band", "depth"]);
  const fitted = readGarmentLayer(model, fit, path, scope);
  if (!fitted.success) return fitted;
  const { layer: { origin }, topology, rest, joints } = fitted.value;
  const entry = initial ?? reader.read({ filmSecond: reader.interval.start });
  if (!entry.success) return entry;
  const actor = entry.value.performers.find(({ id }) => id === wearer);
  const stood = actor && standGarmentWearer(reader, wearer, fitted.value, path);
  if (stood && !stood.success) return stood;
  const [bone, frame] = [...stood?.value ?? []].find(([name]) => name === band.joint) ??
    [];
  const joint: IAutoMovieVector3 | undefined = bone === undefined ? undefined : joints[bone];
  if (!actor || !bone || !frame || !joint) return motionFailure("motion.soft", "reference", band.joint,
    "a common joint on the neutral wearer and the posed performer",
    "The band has no registered attachment frame.", [...path, "band", "joint"]);

  const left: IAutoMovieVector3 = garmentWearerLeft(joints);
  const place = Rigid.preparePoint(actor.root);
  const local = Rigid.prepareLocalDirection(frame);
  const lower: number = band.depth === undefined
    ? Infinity
    : origin.y - band.depth;
  const positions: number[] = new Array<number>(rest.rest.length);
  const anchors: IAutoMovieSoftAnchor[] = [];
  for (let i = 0; i < rest.rest.length; i += 3) {
    const y: number = rest.rest[i + 1]!;
    const x: number = rest.rest[i]! - joint.x;
    const z: number = rest.rest[i + 2]! - joint.z;
    const delta: IAutoMovieVector3 = {
      x: x * left.x + z * left.z,
      y: y - joint.y,
      z: z * left.x - x * left.z,
    };
    const p: IAutoMovieVector3 = place(V.add(frame.position, delta));
    positions[i] = p.x;
    positions[i + 1] = p.y;
    positions[i + 2] = p.z;
    if (y >= lower) anchors.push({
      id: String(i / 3), particle: i / 3, position: null,
      binding: { kind: "actor-bone", actor: wearer, bone, offset: local(delta) },
    });
  }
  if (band.depth !== undefined && !anchors.length) return motionFailure("motion.soft", "range", band.depth,
    "a band containing at least one sewn particle", "No particle lies in the declared band.", [...path, "band"]);
  const rims: Map<string, number> = new Map();
  for (const rim of topology.rims) {
    const name = rim.names[0];
    if (!name || !rim.names.every((id) => id === name)) continue;
    if (rims.has(name)) return motionFailure("motion.soft", "duplicate", name, "one opening per rim name",
      "More than one boundary cycle uses this name.", [...path, "layer"]);
    rims.set(name, rim.particles[0]!);
  }
  return {
    success: true,
    value: {
      type: "indexed-cloth",
      version: 1,
      id: subject,
      units: "meter",
      rest: positions,
      mass: [...rest.mass],
      indices: [...rest.indices],
      ...(rest.uvs && { uvs: [...rest.uvs] }),
      rims: Object.fromEntries(rims),
      solver: { ...structuredClone(fit.solver), ...rest.solver },
      anchors,
      states: [],
      wind: null,
      colliders: structuredClone(fit.colliders),
      selfCollision: fit.selfCollision,
    },
  };
}
