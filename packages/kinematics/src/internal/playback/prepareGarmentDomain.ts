import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerScope,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

// Resolve a layer in the prop's lexical scope once, before the physics
// clock starts. The sewn product retains physical rows across UV seams.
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
  const { dressing, band } = fit;
  if (band.depth < 0) return motionFailure("motion.soft", "range", band.depth,
    "a nonnegative depth in metres", "The attachment band extends above its origin.", [...path, "band", "depth"]);
  const selection: IAutoMovieCompilerSelection<"dressing"> = {
    target: "dressing", id: dressing.id, scope: dressing.type === "reference" ? dressing.scope ?? scope : scope,
  };
  const layers = model.product(selection, { type: "layers" });
  if (!layers.success) return layers;
  const layer = layers.value.find(({ id }) => id === fit.layer);
  if (!layer) return motionFailure("motion.soft", "reference", fit.layer, "a layer of the selected dressing",
    "The dressing has no layer with this id.", [...path, "layer"]);
  const { rest, cut, origin } = layer;
  if (!rest || !cut.topology) return motionFailure("motion.soft", "unsupported", layer.id,
    "a sewn rest mesh with measured indexed compliance",
    "The selected layer lacks physical particles or their fabric law.", [...path, "layer"]);
  const neutral = model.product(selection, { type: "wearer" });
  if (!neutral.success) return neutral;
  const entry = initial ?? reader.read({ filmSecond: reader.interval.start });
  if (!entry.success) return entry;
  const actor = entry.value.performers.find(({ id }) => id === wearer);
  const bone = actor?.bones?.find((row) => row?.bone === band.joint);
  const joint = bone && neutral.value.joints[bone.bone];
  if (!actor || !bone || !joint) return motionFailure("motion.soft", "reference", band.joint,
    "a common joint on the neutral wearer and the posed performer",
    "The band has no registered attachment frame.", [...path, "band", "joint"]);

  // The support provides a joint centre in model metres. Translate the
  // whole panel with that centre, then bind offsets in the actual entry
  // bone frame. Its initial rotation must not rotate the cloth twice.
  const place = Rigid.preparePoint(actor.root);
  const local = Rigid.prepareLocalDirection(Rigid.bone(bone));
  const lower: number = origin.y - band.depth;
  const positions: number[] = new Array<number>(rest.rest.length);
  const anchors: IAutoMovieSoftAnchor[] = [];
  for (let i = 0; i < rest.rest.length; i += 3) {
    const y: number = rest.rest[i + 1]!;
    const delta: IAutoMovieVector3 = {
      x: rest.rest[i]! - joint.x, y: y - joint.y, z: rest.rest[i + 2]! - joint.z,
    };
    const p = place({
      x: bone.worldPosition.x + delta.x, y: bone.worldPosition.y + delta.y, z: bone.worldPosition.z + delta.z,
    });
    positions[i] = p.x;
    positions[i + 1] = p.y;
    positions[i + 2] = p.z;
    if (y >= lower) anchors.push({
      id: String(i / 3), particle: i / 3, position: null,
      binding: { kind: "actor-bone", actor: wearer, bone: bone.bone, offset: local(delta) },
    });
  }
  if (!anchors.length) return motionFailure("motion.soft", "range", band.depth,
    "a band containing at least one sewn particle", "No particle lies in the declared band.", [...path, "band"]);
  const rims: Map<string, number> = new Map();
  for (const rim of cut.topology.rims) {
    const name = rim.names[0];
    if (!name || !rim.names.every((id) => id === name)) continue;
    if (rims.has(name)) return motionFailure("motion.soft", "duplicate", name, "one opening per rim name",
      "More than one boundary cycle uses this name.", [...path, "layer"]);
    rims.set(name, rim.particles[0]!);
  }
  return { success: true, value: {
    type: "indexed-cloth", version: 1, id: subject, units: "meter",
    rest: positions, mass: [...rest.mass], indices: [...rest.indices],
    ...(rest.uvs && { uvs: [...rest.uvs] }), rims: Object.fromEntries(rims),
    solver: { ...structuredClone(fit.solver), ...rest.solver }, anchors, states: [], wind: null,
    colliders: structuredClone(fit.colliders), selfCollision: fit.selfCollision,
  } };
}
