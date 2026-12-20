import { AutoMovieGeometryHumanoidRings } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanObservationFrame } from "./humanObservationFrame";
import { humanPolygonMesh } from "./humanPolygonMesh";
import { materialSiteFailure } from "./materialSiteFailure";
import type { materialSiteInput } from "./materialSiteInput";

type Bone = IAutoMovieResolveHumanoidRingModules.IBone;
type Point = IAutoMovieVector3;
type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

/** One module in the same canonical coordinates and winding as model.polygon. */
export function materialSiteMesh(input: ReturnType<typeof materialSiteInput>): Result<{
  bone: AutoMovieHumanoidBone;
  origin: Point;
  toward: Point;
  mesh: ReturnType<typeof humanPolygonMesh>;
}> {
  const { bone, names, observations } = input;
  try {
    const bones: Bone[] = [];
    for (const name of names) {
      const selected = observations.filter((item) => item.joint === name);
      const item = selected[0];
      if (!item || selected.length !== 1 || !item.source.trim())
        throw new Error(`Expected one attributed T observation for ${name}.`);
      const frame = humanObservationFrame(item.frame);
      if (!frame) throw new Error(`Unknown observation frame on ${name}.`);
      const unit = frame.unitsPerMetre;
      const convert = (p: Point): [number, number, number] => {
        if (!Number.isFinite(Math.hypot(p.x, p.y, p.z))) throw new Error(`Invalid point on ${name}.`);
        return frame.ring(p);
      };
      if (!(item.radius && item.radius > 0 && Number.isFinite(item.radius)))
        throw new Error(`Missing positive T radius on ${name}.`);
      if (name.endsWith("Hand") && !(item.wristRadius && item.wristRadius > 0 && Number.isFinite(item.wristRadius)))
        throw new Error(`Missing positive T wrist radius on ${name}.`);
      if (name.endsWith("Distal") && !item.toward) throw new Error(`Missing tip on ${name}.`);
      const section = name === "chest" ? item.section : undefined;
      if (name === "chest" && (!section || !(section.depth > 0 && section.breadth > 0) ||
          !Number.isFinite(section.depth) || !Number.isFinite(section.breadth) ||
          (section.height !== undefined && !Number.isFinite(section.height))))
        throw new Error("Missing or invalid measured T chest section.");
      bones.push({
        ...(section ? { section: {
          depth: section.depth / unit, breadth: section.breadth / unit,
          ...(section.height === undefined ? {} : { height: section.height / unit }),
        } } : {}),
        bone: name, parent: name === bone || bone === "chest" ? null : bone,
        position: convert(item.center), radius: item.radius / unit,
        tip: name.endsWith("Distal") ? convert(item.toward!) : null,
        ...(name.endsWith("Hand") ? { wristRadius: item.wristRadius! / unit } : {}),
      });
    }
    const selected = AutoMovieGeometryHumanoidRings.resolve(bones, bone).find((item) => item.bone === bone);
    if (!selected) throw new Error(`Missing surface for ${bone}.`);
    const point = ([z, y, x]: readonly number[]): Point => ({ x: x!, y: y!, z: z! });
    const origin = point(bones[0]!.position);
    const toward = point(bones[0]!.tip ?? bones.find((row) => bone === "chest" ? row.bone === "neck" : row.bone.endsWith("MiddleProximal"))!.position);
    return { success: true, value: { bone, origin, toward, mesh: humanPolygonMesh(selected) } };
  } catch (error) {
    return materialSiteFailure(bone, error);
  }
}
