import {
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanHandParentReadLocate } from "../hand-parent-read/humanHandParentReadLocate";

/** Phases read round each digit's first section. */
const PHASES: number = 64;

// An attached digit starts at an open regular section, so its merge with the
// palm traces a closed crossing only when that whole section lies inside the
// palm: a phase outside it runs the crossing onto the digit's own boundary.
test.each([
  ["m-average", M_AVERAGE],
  ["f-average", F_AVERAGE],
])("%s buries every digit's first section inside the palm all round", (_, person): void => {
  const defined = AutoMovieHumanBodyLaw.define(person.params);
  if (!defined.success) assert.fail(JSON.stringify(defined.errors));
  const { lane } = defined.value;
  assert.equal(lane.handAttachments.length, 10);
  const outside: string[] = [];
  for (const attachment of lane.handAttachments) {
    const part = lane.sourceParts.get(attachment.name);
    assert.ok(part, attachment.name);
    const source = AutoMovieGeometryLoftViewSource.create(part);
    assert.ok(source?.success, attachment.name);
    const first: number = source.value.domain[0];
    const values = AutoMovieGeometryLoftViewRead.values(source.value, first);
    assert.ok(values.success, attachment.name);
    const point = AutoMovieCoreLoftSectionNative.point(values.value);
    assert.ok(point.success, attachment.name);
    const frame = part.axis.at(first);
    for (let k: number = 0; k < PHASES; ++k) {
      const phase: number = (2 * Math.PI * k) / PHASES;
      const local = point.value(phase);
      assert.ok(local.success, attachment.name);
      const world: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        frame.origin,
        AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.scale(frame.u, local.value[0]),
          AutoMovieGeometrySolidVector.scale(frame.v, local.value[1]),
        ),
      );
      const reading = humanHandParentReadLocate(attachment.parent, world);
      if (reading === null || !(reading.margin > 0))
        outside.push(`${attachment.name} phase ${phase.toFixed(3)} margin ${reading?.margin ?? "none"} mm`);
    }
  }
  assert.deepEqual(outside, []);
}, 300_000);
