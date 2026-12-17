import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { custodyMount } from "../../custody/custodyMount";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { compileHumanPart } from "./compileHumanPart";

/** A rejected mount removes only the loading event. Keep the admitted spoon travel and all independent findings. */
export const compileScoop = () => {
  type Instant = "start" | "loading" | "ready" | "scooped" | "lifted" | "end";
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let travel: Reader | undefined;
  let enter: Reader | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    course: Omit<IAutoMovieMotionHumanCustody.IMove<Instant>, "phases">,
    food: { prop: string; point: string } | undefined,
    entered: { warnings?: readonly IAutoMovieMotionError[] } | undefined,
    policy: { readonly interrupts: IAutoMovieMotionHumanPreparedCuts },
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    travel ??=
      compileHumanPart<Instant>({ type: "input", operation: "custodyMove", index: 0, at: "beforeBase" });
    const move: Outcome = travel(
      context,
      phases,
      { operands: [{ type: "custodyMove", props: course }] },
      undefined,
      [],
    )!;
    if (!("success" in
      move))
      throw new Error("A spoon move must report its outcome.");
    const mount: ReturnType<typeof custodyMount> | undefined = food === undefined || !move.success
      ? undefined
      : custodyMount(context, {
          phases,
          time: "scooped",
          prop: food.prop,
          onto: course.prop,
          point: food.point,
        });
    const loaded: boolean = mount?.success !== false;
    enter ??= compileHumanPart<Instant>({ type: "entered", props: {} });
    const prepared: ReturnType<typeof prepareHumanAuthoringResult> = prepareHumanAuthoringResult(
      context,
      {
        phases: loaded
          ? phases
          : {
              ...phases,
              events: () =>
                phases.events().filter(({ name }) => name !== "scooped"),
            },
        base: enter(context, phases, undefined, undefined, [])!,
        parts: mount?.success === true ? [move, mount] : [move],
        ...(loaded ? { decisive: "scooped" } : {}),
        family: "scoop",
        interrupts: policy.interrupts,
      },
    );
    const warnings: readonly IAutoMovieMotionError[] = [
      ...(entered?.warnings ?? []),
      ...(mount !== undefined && !mount.success ? (mount.warnings ?? []) : []),
      ...(prepared.warnings ?? []),
    ];
    const findings: { warnings?: typeof warnings } = warnings.length === 0
      ? {}
      : { warnings };
    return mount?.success === false
      ? {
          success: false,
          value: prepared.value,
          errors: [
            ...mount.errors,
            ...(prepared.success ? [] : prepared.errors),
          ],
          ...findings,
        }
      : { ...prepared, ...findings };
  };
};
