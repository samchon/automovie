import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanLegWalk,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { HUMAN_LEG_BONES_HIP } from "../leg-bones/HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "../leg-bones/HUMAN_LEG_BONES_KNEE";
import { HUMAN_LEG_GIRTH_THIGH } from "../leg-girth/HUMAN_LEG_GIRTH_THIGH";
import { humanLegLawsOf } from "./humanLegLawsOf";

test.each([
  ["f-average", F_AVERAGE],
  ["m-average", M_AVERAGE],
])("%s thigh tape stands on the thigh's girth profile at its own height", (_id, person): void => {
  const measures: IAutoMovieHumanBodyMeasures = AutoMovieHumanBodyAnatomy.resolve(person.params);
  const stature: number = measures.stature;
  const hip: number = HUMAN_LEG_BONES_HIP * stature;
  const knee: number = HUMAN_LEG_BONES_KNEE * stature;
  const law: IAutoMovieHumanLegWalk.ILaw = humanLegLawsOf(
    measures, 1, knee, 0.045 * stature, 0.06 * stature, measures.glutealFurrowHeight + 20, "left",
  );
  const thigh: IAutoMovieHumanLegWalk.ISiteLaw = law("thigh");
  const sites: readonly string[] = law.intermediate ?? [];
  assert.ok(sites.length > 0);

  // Every intermediate row keeps the table's shape: one factor turns each
  // tabulated ratio into its girth.
  const factor: number = law(sites[0]!).girth /
    HUMAN_LEG_GIRTH_THIGH.find(([share]) => `shape.thigh.${share}` === sites[0])![1];
  for (const site of sites) {
    const ratio: number = HUMAN_LEG_GIRTH_THIGH.find(([share]) => `shape.thigh.${share}` === site)![1];
    assert.ok(nclose(law(site).girth, factor * ratio, 1e-12), site);
  }

  // The same profile read at the tape's own share gives the tape itself.
  const profile: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    HUMAN_LEG_GIRTH_THIGH.map(([share]) => share),
    HUMAN_LEG_GIRTH_THIGH.map(([, ratio]) => ratio),
  );
  const share: number = (thigh.height - hip) / (knee - hip);
  assert.ok(share > HUMAN_LEG_GIRTH_THIGH[0]![0], `tape share ${share} inside the table`);
  assert.ok(nclose(factor * AutoMovieGeometryNaturalSpline.evaluate(profile, share), thigh.girth, 1e-12));
});
