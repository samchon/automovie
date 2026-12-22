import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_REFERENCE_SAMPLING } from "../internal/model/HUMAN_REFERENCE_SAMPLING";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAPTURE_POSES } from "./capture/HUMAN_CAPTURE_POSES";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { subjects } from "./subjects";

test("every person names a shape without appearance that prepares the same skin", (): void => {
  function identity(shape: string, parameters: IAutoMovieHumanParameters): string {
    return AutoMovieHumanPreparedSkin.specIdentity({
      revision: shape, parameters, ...HUMAN_REFERENCE_SAMPLING, contact: true,
    });
  }
  for (const [name, { shape, parameters, drawn }] of Object.entries(HUMAN_CAPTURE_PEOPLE)) {
    const off = HUMAN_CAPTURE_PEOPLE[shape];
    assert.ok(off !== undefined, name);
    assert.equal(off.drawn, drawn);
    assert.equal(off.parameters.appearance, undefined);
    assert.equal(off.parameters.pigmentation, undefined);
    assert.equal(identity(shape, bareHumanParameters(parameters)), identity(shape, off.parameters));
  }
  const finished: Readonly<IAutoMovieHumanParameters> = HUMAN_CAPTURE_PEOPLE["f-finished"]!.parameters;
  assert.ok(finished.appearance !== undefined && finished.pigmentation !== undefined);
  assert.notEqual(identity("f-average", finished), identity("f-average", bareHumanParameters(finished)));
  // Leaving the appearance out never edits the person.
  assert.ok(finished.appearance !== undefined && finished.pigmentation !== undefined);
});

test("an explicit person is offered finished and bare in every pose", (): void => {
  const offered: string[] = Object.keys(subjects({ human: HUMAN_CAPTURE_PEOPLE["f-finished"]!.parameters }));
  assert.deepEqual(offered, ["human", "human.shape"].flatMap(
    (name: string): string[] => HUMAN_CAPTURE_POSES.map((pose): string => `${name}@${pose}`),
  ));
});
