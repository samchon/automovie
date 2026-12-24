import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedState,
} from "@automovie/interface";

/** The axes of the world as a frame. */
const WORLD: IAutoMovieResolvedFrameFixed = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/** Write the state of a body as a start in the world, or `null` when it does not exist then. */
export function startFromState(
  { rig, sample }: Pick<IAutoMovieStagedState["bodies"][number], "rig" | "sample">,
): IAutoMovieResolvedBody.IStart | null {
  if (sample.type !== "present") return null;
  const [x, y, z, qx, qy, qz, qw] = sample.frames;
  const [linearX, linearY, linearZ, angularX, angularY, angularZ] = sample.velocities ??
    new Float64Array(6);
  return {
    in: WORLD,
    place: {
      position: { x: x!, y: y!, z: z! },
      rotation: { x: qx!, y: qy!, z: qz!, w: qw! },
    },
    values: sample.values,
    rates: sample.rates ?? new Float64Array(rig.coordinates.length),
    velocity: {
      linear: { x: linearX!, y: linearY!, z: linearZ! },
      angular: { x: angularX!, y: angularY!, z: angularZ! },
    },
  };
}
export namespace startFromState {
  /** The start of a body that nothing places: the origin of the world, with every joint at its rest. */
  export function rest(
    { coordinates }: IAutoMovieStagedState["bodies"][number]["rig"],
  ): IAutoMovieResolvedBody.IStart {
    return {
      in: WORLD,
      place: WORLD.transform,
      values: Float64Array.from(coordinates, ({ rest: value }) => value),
      rates: new Float64Array(coordinates.length),
      velocity: null,
    };
  }
}
