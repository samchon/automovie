import { AutoMovieGeometryHumanoidRings, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanObservationFrame } from "./humanObservationFrame";

type Point = IAutoMovieVector3;
type Observation = IAutoMovieHumanInput.IObservation;
type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];
type Frame = IAutoMovieModelProducts.IHumanoidSite;

interface IFootSite {
  readonly site: Site;
  readonly observations: readonly Observation[];
}

// OpenSim 7e60ab548bd7, Simulation/Model/Station.cpp:44-50,74-78 and
// Simulation/tests/testPoints.cpp:61-85. T carrier rotations are identity.
export function humanFootSite(
  input: IFootSite,
): IAutoMovieResult<Frame, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const { site, observations } = input;
  const side = site.endsWith("Left") ? "left" : "right";
  function read(joint: AutoMovieHumanJointName) {
    const rows = observations.filter((row) => row.posture === "T" && row.joint === joint);
    const item = rows[0];
    const frame = item && humanObservationFrame(item.frame);
    if (rows.length !== 1 || !item?.source.trim() || !frame)
      throw new Error(`Expected one attributed T observation for ${joint}.`);
    return { item, frame };
  }
  try {
    const foot = read(`${side}Foot`);
    const distal = read(`${side}HalluxDistal`);
    const survey = foot.item.foot;
    if (!survey || !distal.item.toward) throw new Error("Missing heel plane or hallux endpoint.");
    const heel: Point = foot.frame.point(survey.heel);
    const tip: Point = distal.frame.point(distal.item.toward);
    const axis: Point = { x: tip.x - heel.x, y: 0, z: tip.z - heel.z };
    const length: number = V.length(axis);
    if (!(length > 0 && Number.isFinite(length)))
      throw new Error("The heel and hallux must define a horizontal axis.");
    const forward: Point = V.scale(axis, 1 / length);
    const normal: Point = { x: 0, y: -1, z: 0 };
    const ankle: Point = foot.frame.point(foot.item.center);
    let point: Point;
    const toe: boolean = site.startsWith("toe");
    if (toe) {
      const root = read(`${side}HalluxProximal`);
      const origin: Point = root.frame.point(root.item.center);
      if (!positive(foot.item.radius) || !positive(distal.item.radius))
        throw new Error("Missing ankle or distal hallux radius.");
      const module = AutoMovieGeometryHumanoidRings.resolve([
        { bone: foot.item.joint, parent: null, position: foot.frame.ring(foot.item.center),
          heel: foot.frame.ring(survey.heel), tip: null, radius: foot.item.radius / foot.frame.unitsPerMetre },
        { bone: distal.item.joint, parent: root.item.joint, position: distal.frame.ring(distal.item.center),
          tip: distal.frame.ring(distal.item.toward), radius: distal.item.radius / distal.frame.unitsPerMetre },
      ], distal.item.joint)[0];
      const end = module?.rings.at(-1);
      if (!end || !positive(end.depth)) throw new Error("Missing distal ring.");
      // The toe can clear the floor even when the heel and ball are planted.
      const bottom: Point = end.points.reduce((a, b) => a.y < b.y ? a : b);
      point = V.subtract({ x: bottom.z, y: bottom.y, z: bottom.x }, origin);
    } else {
      let station: Point;
      if (site.startsWith("heel")) {
        if (!positive(survey.heelBreadth)) throw new Error("Missing heel breadth.");
        station = foot.frame.point(survey.heelMiddle);
      } else if (site.startsWith("ball")) {
        if (!positive(survey.ballBreadth)) throw new Error("Missing metatarsal breadth.");
        station = foot.frame.point(survey.ballMiddle);
        const offset = V.dot(V.subtract(station, heel), forward);
        if (!(offset > 0 && offset < length)) throw new Error("Ball outside the measured sole.");
      } else if (site.startsWith("sole")) {
        if (!positive(survey.heelBreadth)) throw new Error("Missing heel breadth.");
        station = V.prepareLerp(foot.frame.point(survey.heelMiddle), tip)(0.5);
      } else throw new Error("Unknown plantar site.");
      point = V.subtract({ ...station, y: heel.y }, ankle);
    }
    if (!Number.isFinite(V.length(point)) || !Number.isFinite(V.length(forward)))
      throw new Error("Invalid local foot frame.");
    return { success: true, value: {
      bone: toe ? `${side}Toes` : `${side}Foot`, point, normal, forward,
    } };
  } catch (error) {
    return { success: false, value: null, errors: [humanFinding(
      "human.humanoidSite", "unsupported", ["observations"], `a measured T surface for ${site}`,
      error instanceof Error ? error.message : "Invalid plantar frame.",
    )] };
  }
}

function positive(value: number | undefined): value is number {
  return value !== undefined && value > 0 && Number.isFinite(value);
}
