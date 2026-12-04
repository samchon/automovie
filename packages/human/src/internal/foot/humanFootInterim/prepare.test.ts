import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootInterimAnkleSource,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanLegWalk,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../test/src/features/internal/people/M_AVERAGE";
import { assert, test } from "../../../../../../test/src/support/unit";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanFootPart } from "../../../generation/AutoMovieHumanFootPart";
import { AutoMovieHumanSiteControls } from "../../../generation/AutoMovieHumanSiteControls";
import { AutoMovieHumanSiteDefinition } from "../../../generation/AutoMovieHumanSiteDefinition";

import { measure } from "../humanFootBreadth/measure";
import { prepare } from "./prepare";

const foot: IAutoMovieHumanFootPart.IInput = {
  name: "foot.left",
  heel: [0, 0, 0],
  along: [1, 0, 0],
  height: 20,
  length: 200,
  poles: [0, 1],
  side: "left",
  order: 16,
  gap: 10,
  metatarsal: {
    span: [80, 120],
    breadth: 40,
    supports: { lateral: 25, medial: 15 },
    transverseScale: 1,
  },
  sites: [0.4, 0.6].map<IAutoMovieHumanFootPart.IInputSite>((share) => ({
    site: share === 0.4 ? "near" : "far",
    law: {
      share,
      edges: [25, 25, -20, -15],
      fullness: { type: "shoulder", shoulder: 0.4 },
    },
  })),
};

void test("reads the same authored millimetre breadth from controls and from a published foot", () => {
  const controls = AutoMovieHumanSiteControls.prepare(AutoMovieHumanFootPart.source(foot));
  const published = AutoMovieHumanSiteDefinition.publish(controls);
  assert.ok(controls.controls);
  assert.ok(published.part);
  const measured = measure(foot, [], controls);
  assert.ok(measured.success);
  assert.ok(measured.value.breadth >= 40 - 1e-8);
  assert.deepEqual(measure(foot, [], published), measured);
  assert.deepEqual(measure(foot, [], {
    ...published,
    controls: null,
    diagnostics: [{
      producer: "view.foot.left",
      level: 2,
      contract: "control admission",
      detail: "The retained controls refused this outline.",
    }],
  }), { success: false, reason: "The retained controls refused this outline." });
});

void test("rejects a displaced ankle without reading the fallback or completing the retained leg", () => {
  const published = AutoMovieHumanSiteDefinition.publish(
    AutoMovieHumanSiteControls.prepare(AutoMovieHumanFootPart.source(foot)),
  );
  const part = published.part;
  assert.ok(part);
  const ankleStation: number = 80;
  const completed: IAutoMovieHumanLegWalk.IDefinition = { ...published, ankleStation };
  const retained: IAutoMovieHumanFootInterimAnkleSource = {
    ankleStation,
    source: {
      part: {
        name: part.name,
        get axis(): IAutoMovieViewPart["axis"] {
          return assert.fail("The explicitly retained axis should own this read.");
        },
      },
      axis: part.axis,
      complete: () => assert.fail("An invalid ankle must not request the complete leg."),
    },
  };
  const dimensions: IAutoMovieHumanFootFrame.IDimensions = { length: 200, breadth: 40, ankle: 60 };
  const measures = AutoMovieHumanBodyAnatomy.resolve(M_AVERAGE.params);
  const anchor = part.axis.at(ankleStation).origin;
  const displaced: AutoMovieVector3Tuple = [anchor[0], anchor[1], anchor[2] - 1];
  for (const source of [completed, retained, { ...completed, ...retained }])
    assert.throws(
      () => prepare("left", dimensions, displaced, source, measures, 1),
      /The left public ankle misses its actual leg source by 1 mm/u,
    );
  assert.throws(
    () => prepare("left", dimensions, displaced, { ...completed, part: null }, measures, 1),
    /The left foot needs its actual prepared leg source/u,
  );
});
