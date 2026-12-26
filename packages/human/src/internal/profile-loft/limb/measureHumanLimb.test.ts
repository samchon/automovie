import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import { measureHumanLimb } from "./measureHumanLimb";

test.each([["trunk", HUMAN_TRUNK_FORM], ["leg", HUMAN_LEG_FORM], ["arm", HUMAN_ARM_FORM]] as const)(
  "more fat of the same girth hides bone and muscle of the %s and deepens its folds", (_, form) => {
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(F1_PARAMETERS);
    const [lean, full] = [0, 10].map((more) =>
      measureHumanLimb(form, { ...body, bodyFatPercentage: body.bodyFatPercentage + more }).swellings);
    for (const [name, { tissue }] of Object.entries(form.swellings)) {
      const change: number = Math.abs(full![name]!) - Math.abs(lean![name]!);
      assert.ok(tissue === "bone" || tissue === "muscle" ? change < 0 : change > 0, `${name} by ${change}`);
    }
  },
);
