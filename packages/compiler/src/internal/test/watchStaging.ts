import type { IAutoMovieCompilerRecords } from "@automovie/interface";
import type { AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { registerPasses } from "../staging-compilation/registerPasses";
import { registerStaging } from "../staging-compilation/registerStaging";

type Passes = AutoMovieKinematicsStepPlaying.IPasses;

/**
 * Open a session for stagings that state every rig in place, whose passes a test sees as the play calls them.
 *
 * @param props.watch Gives the passes that the test hands on by itself. The play takes all others as they are.
 * @param props.asked Hears of every record that is asked for, whether it is computed or found.
 * @param props.wrap Stands between the session and the passes, which register with what it gives.
 */
export function watchStaging(props: {
  readonly watch?: (passes: Passes) => Partial<Passes>;
  readonly asked?: (name: string, unit: string) => void;
  readonly observe?: AutoMovieCompiler.IProps["observe"];
  readonly wrap?: (records: IAutoMovieCompilerRecords) => IAutoMovieCompilerRecords;
}): ReturnType<typeof registerStaging> & { readonly database: IDatabase } {
  const { watch, asked, observe, wrap = (records) => records } = props;
  const database: IDatabase = createDatabase(observe === undefined ? {} : { observe });
  const inner: IAutoMovieCompilerRecords = wrap(
    AutoMovieCompilerRecording.create({ registry: database }),
  );
  const records: typeof inner = {
    record: (definition) => {
      const call = inner.record(definition);
      return (context, input) => {
        asked?.(definition.name, definition.identity?.(input) ?? "");
        return call(context, input);
      };
    },
  };
  const passes: ReturnType<typeof registerPasses> = registerPasses(records);
  return {
    ...registerStaging(
      { records, rig: () => assert.fail("Every body states its rig in place.") },
      (context) => {
        const own: Passes = passes(context);
        return { ...own, ...watch?.(own) };
      },
    ),
    database,
  };
}
