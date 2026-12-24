import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionDefinition,
  IAutoMovieResult,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import { admitProgram } from "../program/admitProgram";
import { programNode } from "../program/programNode";
import type { ICallList } from "./ICallList";
import type { IPerformanceCall } from "./IPerformanceCall";
import { readCueTracks } from "./readCueTracks";

export function readCalls(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
): IAutoMovieResult<ICallList, Registry.IRelative<string>, null> {
  const root: Context.IMember<Performance> | undefined = context.member(
    "performance",
    selection.id,
    selection.scope,
  );
  if (!root) return motionFailure("motion.schedule", "reference", selection.id,
    "a visible performance", "No performance exists at this selection.");
  const cues: ReturnType<typeof readCueTracks> = readCueTracks(root);
  if (!cues.success) return { ...cues, value: null };
  const owners: IAutoMovieCompilerOwner[] = [
    ...(selection.scope ?? []),
    { type: "performance", id: selection.id },
  ];
  const performers: string[] = [];
  const calls: IPerformanceCall[] = [];
  const errors: Registry.IRelative<string>[] = [];
  const members: Context.IProjection<Performance["performers"]> = root.child(
    "performers",
  )!;
  for (let i: number = 0;; i++) {
    const row: Context.IProjection<Performance.IPerformer> | undefined = members.child(
      i,
    );
    if (!row) break;
    const performer: string = row.child("id")!.value;
    if (performers.includes(performer))
      errors.push(motionFinding("motion.schedule", "duplicate", ["performers", i, "id"], performer,
        "a unique performer", "The performer is ambiguous.", "Rename one performer."));
    performers.push(performer);
    const ids: Set<string> = new Set();
    for (const [ordinal, action] of row.child("actions")!.value.entries()) {
      const site: (string | number)[] = ["performers", i, "actions", ordinal];
      if (ids.has(action.id)) errors.push(motionFinding("motion.schedule", "duplicate", [...site, "id"], action.id,
        "a unique action", "The action anchor is ambiguous.", "Rename one action."));
      ids.add(action.id);
      const scope: IAutoMovieCompilerOwner[] = [
        ...owners,
        { type: "performer", id: performer },
        { type: "action", id: action.id },
      ];
      const ref: typeof action.program = action.program;
      const node: Context.IData<IAutoMovieMotionDefinition> | null = ref.type === "program"
        ? ref
        : programNode(
            context,
            ref.id,
            ref.scope ?? scope,
            ref.scope === undefined,
          );
      if (!node) {
        errors.push(
          motionFinding(
            "motion.program",
            "reference",
            [...site, "program"],
            ref.id,
            "a visible program",
            "The program is missing.",
            "Declare it in this scope or an enclosing scope.",
          ),
        );
        continue;
      }
      const program: ReturnType<typeof admitProgram> = admitProgram(
        context,
        node,
        ref.type === "program" ? scope : (ref.scope ?? []),
      );
      if (program.success)
        calls.push({ performer, index: i, ordinal, action, program: program.value });
      else errors.push(...program.errors.map((e) => ({ ...e, segments: [...site, "program", ...e.segments] })));
    }
  }
  const speech: readonly ICallList.ISpeech[] = (root.field("speech")?.value ?? []).map(
    (track, index) => ({ index, track }),
  );
  for (const { index, track } of speech) if (
    !performers.includes(track.performer)
  )
    errors.push(motionFinding("motion.speech", "reference", ["speech", index, "performer"], track.performer,
      "a performer of this performance", `No performer is there to speak the line "${track.line}".`,
      "Name a performer of this performance."));
  if (errors.length) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      performers,
      calls,
      cues: cues.value,
      ...(speech.length && { speech }),
    },
  };
}
