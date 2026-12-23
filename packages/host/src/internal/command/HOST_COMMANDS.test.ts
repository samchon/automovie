import assert from "node:assert/strict";
import { AutoMovieRenderCapturePlanKeys } from "@automovie/render";
import { test } from "vitest";

import { HOST_COMMANDS } from "./HOST_COMMANDS";
import type { IHostOption } from "./IHostOption";

test("each command has one name, and its forms cite only options it reads or request keys", (): void => {
  const names: string[] = HOST_COMMANDS.map(({ name }): string => name);
  assert.deepEqual(names, [...new Set(names)]);
  for (const command of HOST_COMMANDS) {
    const options: string[] = command.options.map(
      ({ name }: IHostOption): string => name,
    );
    assert.deepEqual(options, [...new Set(options)], command.name);
    const known: ReadonlySet<string> = new Set([
      ...options,
      ...AutoMovieRenderCapturePlanKeys,
    ]);
    const cited: string[] = command.forms.flatMap((form: string): string[] =>
      [...form.matchAll(/--([a-z0-9-]+)/gu)].map(
        ([, name]: RegExpExecArray): string => name!,
      ),
    );
    assert.deepEqual(
      cited.filter((name: string): boolean => !known.has(name)),
      [],
      command.name,
    );
  }
});
