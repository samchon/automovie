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

export function materialSiteMesh(
  input: ReturnType<typeof materialSiteInput>,
): Result<ISeat | ISurface> {
  const { bone, names, observations } = input;
  try {
    const bones: Bone[] = [];
    let thumb: ISurface["thumb"];
    let floor: number = Infinity;
    let crown: number | undefined;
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
        if (!Number.isFinite(Math.hypot(p.x, p.y, p.z)))
          throw new Error(`Invalid point on ${name}.`);
        return frame.ring(p);
      };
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
      if (!(item.radius && item.radius > 0 && Number.isFinite(item.radius)))
        throw new Error(`Missing positive T radius on ${name}.`);
      if (bone.endsWith("Hand") && name.endsWith("ThumbMetacarpal")) {
        const [z, y, x] = convert(item.center);
        thumb = { centre: { x, y, z }, radius: item.radius / unit };
        continue;
      }
      if (
        name.endsWith("Hand") &&
        !(item.wristRadius &&
        item.wristRadius > 0 &&
        Number.isFinite(item.wristRadius))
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
      const section = trunk ? item.section : undefined;
      if (trunk && (!section || !(section.depth > 0 && section.breadth > 0) ||
          !Number.isFinite(section.depth) || !Number.isFinite(section.breadth) ||
          (section.height !== undefined && !Number.isFinite(section.height))))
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
    const selected = AutoMovieGeometryHumanoidRings.resolve(bones, bone).find(
      (item) => item.bone === bone,
    );
    if (!selected) throw new Error(`Missing surface for ${bone}.`);
    const point = ([z, y, x]: readonly number[]): Point => ({
      x: x!,
      y: y!,
      z: z!,
    });
    const origin: Point = point(bones[0]!.position);
    if (bone === "hips" && input.seat) {
      // The lower ring centre is the shared vertex of the polygon's flat cap.
      // OpenSim 7e60ab548bd7, Simulation/Model/Station.cpp:44-50,74-78 and
      // Simulation/tests/testPoints.cpp:61-85 store a station in its carrier.
      const cap: IAutoMovieResolveHumanoidRingModules.IRing = selected.rings[0]!;
      const offset: Point = {
        x: cap.centre.z - origin.x,
        y: cap.centre.y - origin.y,
        z: cap.centre.x - origin.z,
      };
      if (selected.basePole || !(cap.depth > 0 && cap.breadth > 0 && offset.y < 0 &&
          Number.isFinite(Math.hypot(offset.x, offset.y, offset.z))))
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
      mesh: humanPolygonMesh(selected),
    };
    if (thumb) surface.thumb = thumb;
    if (bone.endsWith("Hand"))
      surface.knuckleRadius =
        bones.find((row) => row.bone.endsWith("MiddleProximal"))!.radius;
    if (crown !== undefined) {
      if (!(crown >
        floor))
        throw new Error("The crown must be above the floor.");
      surface.height = { crown, floor };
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
      surface.centre = { x: middle(0), y: middle(1), z: middle(2) };
    }
    if (bone === "chest")
      surface.shoulders = {
        leftUpperArm: point(bones.find((row) => row.bone === "leftUpperArm")!.position),
        rightUpperArm: point(bones.find((row) => row.bone === "rightUpperArm")!.position),
      };
    return { success: true, value: surface };
  } catch (error) {
    return materialSiteFailure(bone, error);
  }
}
type Bone = IAutoMovieResolveHumanoidRingModules.IBone;
type Point = IAutoMovieVector3;

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

interface ISeat {
  bone: "hips";
  point: Point;
}

interface ISurface {
  bone: AutoMovieHumanoidBone;
  origin: Point;
  toward: Point;
  centre?: Point;
  knuckleRadius?: number;
  thumb?: { centre: Point; radius: number };
  height?: { floor: number; crown: number };
  shoulders?: { leftUpperArm: Point; rightUpperArm: Point };
  mesh: ReturnType<typeof humanPolygonMesh>;
}
