import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import { openMotionTake } from "./openMotionTake";

/** Dispatch a motion-take operation for the production. */
export async function runMotionTakeCommand(props: {
  root: string;
  args: readonly string[];
}): Promise<string> {
  const [mode, source, artifact, seconds, entry, side, ...rest] = props.args;
  if (
    !source ||
    !artifact ||
    rest.length ||
    (mode === "save"
      ? !seconds ||
        !/^(?:0|[1-9]\d*)(?:\.\d+)?$/u.test(seconds) ||
        (entry !== undefined && !/^(0|[1-9]\d*)$/u.test(entry)) ||
        (side !== undefined && side !== "before" && side !== "after")
      : (mode !== "open" && mode !== "branch") || seconds !== undefined)
  )
    throw new Error(
      [
        "Usage:",
        "automovie motion-take save <source-module> <new-artifact> <output-seconds> [entry] [before|after]",
        "automovie motion-take open <source-module> <artifact>",
        "automovie motion-take branch <branch-source-module> <new-artifact>",
      ].join("\n"),
    );

  const { take, replay }: AutoMovieCliMotionTake.IOpenResult = await openMotionTake({
    root: props.root,
    source,
    artifact,
    ...(mode === "save"
      ? {
          create: {
            mode,
            outputSeconds: Number(seconds),
            ...(entry === undefined ? {} : { entry: Number(entry) }),
            ...(side === "before" || side === "after" ? { side } : {}),
          },
        }
      : mode === "branch"
        ? { create: { mode } }
        : {}),
  });
  if (mode !== "open") return JSON.stringify(take);

  const secondsAtAnchor: number = take.anchor.sourceSeconds;
  const performance: AutoMovieCliMotionTake.IPerformance = replay.performanceAt(
    secondsAtAnchor,
  );
  return JSON.stringify({
    take,
    poses: Object.fromEntries(
      performance.performers.map(({ subject }) => [
        subject,
        performance.pose(subject)(secondsAtAnchor),
      ]),
    ),
  });
}
