import { AutoMovieEngineEntity, AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";

/** Place the authored drives and bind the load to the displayed holder. */
export function moveLoad<Machine extends string, Load extends string>(
  props: AutoMovieMotionMachine.IHandling<Machine, Load>,
): AutoMovieMotionMachine.IHandlingResult<Machine, Load> {
  const { entity, placement, start, approach, carry, retreat } = props;
  const phases: readonly AutoMovieMotionMachine.IHandlingPhase<Machine>[] = [
    approach,
    ...carry,
    retreat,
  ];
  const result:
    | IAutoMovieMotionProp.ISuccess<Machine>
    | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate({
      entity,
      placement,
      tracks: phases.flatMap(
        ({ end, moves }, index): IAutoMovieMotionProp.ITrack<Machine>[] =>
          moves.map(
            ({ link, from, to }): IAutoMovieMotionProp.ITrack<Machine> => ({
              link,
              profile: {
                type: "minimum-jerk",
                start: phases[index - 1]?.end ?? start,
                end,
                from,
                to,
              },
            }),
          ),
      ),
    });
  if (!result.success) return result;
  const grip: number = approach.end;
  const release: number = carry.at(-1)!.end;
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    { name: "grip", time: grip },
    { name: "release", time: release },
  ];
  const initial: IAutoMovieRigidTransform = {
    position: { ...props.loadPlacement.position },
    rotation: { ...props.loadPlacement.rotation },
  };
  const mounted: ReturnType<typeof AutoMovieEngineMotionFrame.attach> =
    AutoMovieEngineMotionFrame.attach({
      child: (): IAutoMovieRigidTransform => initial,
      time: grip,
      parents: [
        {
          frame: AutoMovieEngineEntity.prepareReader(result.plan).link(
            props.holder,
          ),
          weight: (): number => 1,
        },
      ],
    });
  if (!mounted.success) return mounted;
  const placed: IAutoMovieRigidTransform = mounted.value.transform(release);
  return {
    success: true,
    value: {
      machine: { ...result.plan, instants },
      load: {
        entity: props.load,
        start: grip,
        end: release,
        cycles: [],
        instants: [...instants],
        rate: (): null => null,
        pose: (t: number): IAutoMovieMotionPose<Load> => ({
          root:
            t <= grip
              ? initial
              : t >= release
                ? placed
                : mounted.value.transform(t),
          links: {},
          travels: {},
        }),
      },
    },
  };
}
