import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Resolve the entry, hold and exit clock for one legged pose declaration. */
export function compileLeggedPoseKeys(
  props: IAutoMovieMotionEquine.IPhases,
  program: IAutoMovieMotionEquine.PoseProgram,
): IAutoMovieMotionMovementLeggedPose {
  if (program.type === "steps") return stepsOverEntry(props, program);
  if (program.type === "alternating")
    return compileLeggedPoseKeys(props, alternate(program));
  const { keys, gather, end } = program;
  const held: number = props.start + props.entry;
  const release: number = held + props.hold;
  const finish: number = release + props.exit;
  return {
    type: "leggedPose",
    entity: props.entity,
    table: props.table,
    body: props.body,
    ground: props.ground,
    keys: [
      { time: props.start, posture: "stand", stop: true },
      ...(gather === undefined
        ? []
        : [{ ...gather, time: props.start + props.entry / 2 }]),
      ...keys.map(
        ({ share, ...key }): IAutoMovieMotionLegged.IPoseKey => ({
          ...key,
          time: held + share * props.hold,
        }),
      ),
      {
        ...end,
        time: finish,
        posture: "stand",
        stop: true,
      },
    ],
    ...(program.shakes === undefined ? {} : {
      shakes: program.shakes.map(({ window, ...shake }) => ({
        ...shake,
        start: window === "hold" ? held : props.start,
        end: window === "hold" ? release : finish,
      })),
    }),
  };
}

/** Distribute complete pairs, or pairs with one final landing, across the hold. */
function alternate(
  program: Extract<IAutoMovieMotionEquine.PoseProgram, { type: "alternating" }>,
): Extract<IAutoMovieMotionEquine.PoseProgram, { type: "keyed" }> {
  const { pair, count, finish, advance, downward, gather } = program;
  const last: number = 2 * count - (finish === "first" ? 2 : finish === "second" ? 1 : 0);
  function reaches(limbs: readonly string[], z: number): IAutoMovieMotionLegged.IPoseReach[] {
    return limbs.map((effector: string) => ({
      effector,
      point: { x: 0, y: 0, z },
      frame: "rest",
    }));
  }
  return {
    type: "keyed",
    gather,
    keys: Array.from({ length: last + 1 }, (_, index: number) => ({
      ...(index % 2 === 0
        ? {
            ...pair[0],
            ...(downward === undefined ? {} : { pitch: -downward }),
            ...(advance === undefined ? {} : {
              reaches: reaches(advance.landing, advance.length * (index / 2)),
            }),
          }
        : pair[1]),
      share: last === 0 ? 0.5 : index / last,
    })),
    end: advance === undefined ? undefined : {
      reaches: reaches(advance.end, advance.length * count),
    },
  };
}

function stepsOverEntry(
  props: IAutoMovieMotionEquine.IPhases,
  program: Extract<IAutoMovieMotionEquine.PoseProgram, { type: "steps" }>,
): IAutoMovieMotionMovementLeggedPose {
  const keys: IAutoMovieMotionLegged.IPoseKey[] = [
    { time: props.start, posture: "stand", stop: true },
  ];
  const places: Map<string, IAutoMovieVector3> = new Map();
  const reaches = (): IAutoMovieMotionLegged.IPoseReach[] =>
    [...places].map(([effector, point]: [string, IAutoMovieVector3]) => ({
      effector,
      point,
      frame: "rest",
    }));
  const { count, stride, sequence, limbs, lift } = program;
  const cycles = Array.from({ length: count }, (_, index: number) => index + 1);
  const total: number = cycles.length * sequence.length;
  let index: number = 0;
  for (const cycle of cycles) {
    const point: IAutoMovieVector3 = "length" in stride
      ? { x: 0, y: 0, z: stride.length * cycle }
      : { x: (stride.side === "left" ? stride.width : -stride.width) * cycle, y: 0, z: 0 };
    for (const step of sequence) {
      for (const limb of step.limbs)
        places.set(limb, { ...point, y: point.y + lift });
      keys.push({
        time: props.start + ((index + 0.5) / total) * props.entry,
        posture: "stand",
        planted: limbs.filter(
          (limb: AutoMovieQuadrupedLimb): boolean => !step.limbs.includes(limb),
        ),
        reaches: reaches(),
        pitch: step.pitch,
      });
      for (const limb of step.limbs) places.set(limb, point);
      keys.push({
        time: props.start + ((index + 1) / total) * props.entry,
        posture: "stand",
        reaches: reaches(),
      });
      index++;
    }
  }
  keys.push({
    time: props.start + props.entry + props.hold + props.exit,
    posture: "stand",
    reaches: reaches(),
    stop: true,
  });
  return {
    type: "leggedPose",
    entity: props.entity,
    table: props.table,
    body: props.body,
    ground: props.ground,
    keys,
  };
}
