import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieFigureBone,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveRingModules } from "../ring-modules/resolveRingModules";
import { humanObservationFrame } from "./humanObservationFrame";
import { humanPolygonMesh } from "./humanPolygonMesh";
import { materialSiteFailure } from "./materialSiteFailure";
import type { materialSiteInput } from "./materialSiteInput";

/**
 * @reference [OpenSim](https://github.com/opensim-org/opensim-core): the station kept
 * in its carrier
 */
export function materialSiteMesh(
  input: ReturnType<typeof materialSiteInput>,
): Result<ISeat | ISurface> {
  const { bone, names, observations } = input;
  try {
    const bones: Bone[] = [];
    let thumb: ISurface["thumb"];
    let floor: number = Infinity;
    let crown: number | undefined;
    let oppositeHipX: number | undefined;
    // Place each observation once. Preserve diagnostic order even if the
    // survey presents an ambiguous joint before a missing one.
    const ordered: (typeof observations[number] | null | undefined)[] = [];
    for (const observation of observations) {
      const index: number = names.indexOf(observation.joint);
      if (index >= 0)
        ordered[index] = ordered[index] === undefined ? observation : null;
    }
    for (const [index, name] of names.entries()) {
      const item = ordered[index];
      if (!item || !item.source.trim())
        throw new Error(`Expected one attributed T observation for ${name}.`);
      const frame = humanObservationFrame(item.frame);
      if (!frame) throw new Error(`Unknown observation frame on ${name}.`);
      const unit = frame.unitsPerMetre;
      const convert = (p: Point): [number, number, number] => {
        // Detect overflow in the length of the measured point.
        if (AutoMovieGeometryMath.hypot(p.x, p.y, p.z) === Infinity)
          throw new Error(`Invalid point on ${name}.`);
        return frame.ring(p);
      };
      if (
        bone.endsWith("UpperLeg") &&
        name !== bone &&
        name.endsWith("UpperLeg")
      ) {
        oppositeHipX = convert(item.center)[0];
        continue;
      }
      if (bone === "spine" && (name === "leftFoot" || name === "rightFoot")) {
        if (!item.foot) throw new Error(`Missing heel on ${name}.`);
        floor = Math.min(floor, convert(item.foot.heel)[1]);
        continue;
      }
      if (bone === "spine" && name === "head") {
        if (!item.toward) throw new Error("Missing measured crown.");
        crown = convert(item.toward)[1];
        continue;
      }
      if (item.radius === undefined || item.radius <= 0)
        throw new Error(`Missing positive T radius on ${name}.`);
      if (bone.endsWith("Hand") && name.endsWith("ThumbMetacarpal")) {
        const [x, y, z] = convert(item.center);
        thumb = { centre: { x, y, z }, radius: item.radius / unit };
        continue;
      }
      if (
        name.endsWith("Hand") &&
        (item.wristRadius === undefined || item.wristRadius <= 0)
      )
        throw new Error(`Missing positive T wrist radius on ${name}.`);
      const tip = name.endsWith("Distal") ||
        (bone === "head" &&
        (name === "head" ||
        name === "jaw"));
      if (tip && !item.toward) throw new Error(`Missing tip on ${name}.`);
      const trunk: boolean = name === "chest" ||
        name === "hips" ||
        name === "spine";
      const section = trunk || (bone === "head" && name === "head")
        ? item.section
        : undefined;
      if (
        (trunk ||
        section) &&
        (!section ||
        section.depth <= 0 ||
        section.breadth <= 0)
      )
        throw new Error(`Missing or invalid measured T ${name} section.`);
      bones.push({
        ...(section ? { section: {
          depth: section.depth / unit, breadth: section.breadth / unit,
          ...(section.height === undefined ? {} : { height: section.height / unit }),
        } } : {}),
        bone: name, parent: bone.endsWith("LowerLeg") || bone.endsWith("LowerArm")
          ? name === bone ? names[2]! : name === names[1] ? bone : null
          : name === bone || bone === "chest" ? null : bone,
        position: convert(item.center), radius: item.radius / unit,
        tip: tip ? convert(item.toward!) : null,
        ...(name.endsWith("Hand") ? { wristRadius: item.wristRadius! / unit } : {}),
      });
    }
    const selected = resolveRingModules(bones, bone, oppositeHipX).find(
      (item) => item.bone === bone,
    );
    if (!selected) throw new Error(`Missing surface for ${bone}.`);
    const point = ([x, y, z]: readonly number[]): Point => ({
      x: x!,
      y: y!,
      z: z!,
    });
    const origin: Point = point(bones[0]!.position);
    if (bone === "hips" && input.seat) {
      // The lower ring centre is the shared vertex of the polygon's flat cap. A station is
      // stored in its carrier, as in OpenSim.
      const cap: IAutoMovieRingModule.IRing = selected.rings[0]!;
      const offset: Point = {
        x: cap.centre.x - origin.x,
        y: cap.centre.y - origin.y,
        z: cap.centre.z - origin.z,
      };
      // Detect overflow in the displacement from the pelvis to the cap.
      if (selected.basePole || cap.depth <= 0 || cap.breadth <= 0 || offset.y >= 0 ||
          AutoMovieGeometryMath.hypot(offset.x, offset.y, offset.z) === Infinity)
        throw new Error("Missing lower support plane on the pelvis.");
      return { success: true, value: { bone, point: offset } };
    }
    const toward: Point = point(bones[0]!.tip ?? (bone.endsWith("Hand")
      ? bones.find((row: Bone): boolean => row.bone.endsWith("MiddleProximal"))!
      : bones[1]!).position);
    const surface: ISurface = {
      bone,
      origin,
      toward,
      ends: Object.fromEntries(
        bones.slice(1).map((row) => [row.bone, point(row.position)]),
      ),
      mesh: humanPolygonMesh(selected),
    };
    if (thumb) surface.thumb = thumb;
    if (bone.endsWith("Hand"))
      surface.knuckleRadius =
        bones.find((row) => row.bone.endsWith("MiddleProximal"))!.radius;
    if (crown !== undefined) {
      if (crown <= floor) throw new Error("The crown must be above the floor.");
      surface.height = { crown, floor };
    }
    if (bone === "neck" || bone === "chest") {
      // The last chest ring is the neck's base, above its buried bevel.
      const base = selected.rings.at(bone === "neck" ? -2 : -1)!;
      surface.depth =
        { rear: base.centre.z - base.depth, front: base.centre.z + base.depth };
    }
    if (bone === "head" || bone === "hips") {
      const p = surface.mesh.positions;
      const middle = (axis: number): number => {
        let low = Infinity;
        let high = -Infinity;
        for (let i = axis; i < p.length; i += 3) {
          low = Math.min(low, p[i]!);
          high = Math.max(high, p[i]!);
        }
        return (low + high) * 0.5;
      };
      surface.ends.centre = { x: middle(0), y: middle(1), z: middle(2) };
    }
    return { success: true, value: surface };
  } catch (error) {
    return materialSiteFailure(bone, error);
  }
}
type Bone = IAutoMovieFigureBone;
type Point = IAutoMovieVector3;

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

interface ISeat {
  bone: "hips";
  point: Point;
}

interface ISurface {
  bone: string;
  origin: Point;
  toward: Point;
  /** The other joints and the centre of the surface, by the names that the stations of regions use. */
  ends: Record<string, Point>;
  knuckleRadius?: number;
  thumb?: { centre: Point; radius: number };
  height?: { floor: number; crown: number };
  depth?: { rear: number; front: number };
  mesh: ReturnType<typeof humanPolygonMesh>;
}
