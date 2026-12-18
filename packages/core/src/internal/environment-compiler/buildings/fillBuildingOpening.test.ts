import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose } from "@automovie/config";

import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { triangulateRegion } from "../../planar-region/triangulateRegion";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { layEnvironmentPlate } from "../layEnvironmentPlate";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { fillBuildingOpening } from "./fillBuildingOpening";

describe("fillBuildingOpening", (): void => {
  it("refuses an aperture that is missing, unknown or not a positive size", (): void => {
    const cases: readonly [
      fill: IAutoMovieEnvironmentOpeningFillModel,
      paths: readonly (readonly [string, unknown])[],
    ][] = [
      [
        { ...MODEL_FILL, aperture: "ghost" },
        [["opening.fill.aperture", "ghost"]],
      ],
      [
        {
          ...MODEL_FILL,
          model: { type: "compiled", model: withAperture({ width: 0 }) },
        },
        [["opening.fill.aperture.width", 0]],
      ],
      [
        {
          ...MODEL_FILL,
          model: {
            type: "compiled",
            model: withAperture({ height: undefined as never }),
          },
        },
        [["opening.fill.aperture.height", null]],
      ],
    ];
    for (const [fill, expected] of cases) {
      const { context, findings } = inspect();
      assert.equal(fillBuildingOpening(fill, "opening.fill", 0.2, context), null);
      assert.deepEqual(
        findings.map(({ axis, value }) => [axis, value]),
        expected,
      );
    }
  });

  it("refuses invalid joints and values", (): void => {
    const cases: readonly [
      fill: IAutoMovieEnvironmentOpeningFillModel,
      axis: string,
      value: unknown,
      reason: RegExp,
    ][] = [
      [
        { ...MODEL_FILL, joints: ["ghost"] },
        "opening.fill.joints.0",
        "ghost",
        /no hinge or slider/,
      ],
      [
        { ...MODEL_FILL, values: { nope: 1 } },
        "opening.fill.values.nope",
        1,
        /is none of the joints/,
      ],
      [
        { ...MODEL_FILL, joints: ["hinge"], values: { hinge: -10 } },
        "opening.fill.values.hinge",
        -10,
        /outside its range/,
      ],
    ];
    for (const [fill, axis, value, reason] of cases) {
      const { context, findings } = inspect();
      assert.equal(fillBuildingOpening(fill, "opening.fill", 0.2, context), null);
      assert.deepEqual(
        findings.map(({ axis, value }) => [axis, value]),
        [[axis, value]],
      );
      assert.match(findings[0]!.reason, reason);
    }
  });

  it("refuses an origin off the frame's foot and a leaf beyond the frame", (): void => {
    const moved = inspect();
    assert.equal(
      fillBuildingOpening(
        {
          ...MODEL_FILL,
          model: { type: "compiled", model: shifted(DOOR, 0.1) },
        },
        "opening.fill",
        0.2,
        moved.context,
      ),
      null,
    );
    assert.equal(moved.findings.length, 1);
    assert.equal(moved.findings[0]!.axis, "opening.fill.model");
    const origin = moved.findings[0]!.value as { x: number; y: number };
    assert.ok(nclose(origin.x, 0.1, 1e-12));
    assert.ok(nclose(origin.y, 0, 1e-12));
    assert.match(
      moved.findings[0]!.reason,
      /origin lies \(-0\.09\d*, .*\) m from the middle/,
    );

    const over = inspect();
    assert.equal(
      fillBuildingOpening(
        {
          ...MODEL_FILL,
          model: { type: "compiled", model: overhanging() },
        },
        "opening.fill",
        0.2,
        over.context,
      ),
      null,
    );
    assert.equal(over.findings.length, 1);
    assert.equal(over.findings[0]!.axis, "opening.fill.model");
    assert.ok(nclose(over.findings[0]!.value as number, 0.3, 1e-12));
    assert.match(over.findings[0]!.reason, /reaches .* m beyond the frame/);
  });

  it("refuses a moving leaf that leaves no measured frame behind", (): void => {
    const { context, findings } = inspect();
    const fill: IAutoMovieEnvironmentOpeningFillModel = {
      ...MODEL_FILL,
      joints: ["hinge"],
      model: { type: "compiled", model: movingOnly() },
    };
    assert.equal(fillBuildingOpening(fill, "opening.fill", 0.2, context), null);
    assert.deepEqual(
      findings.map(({ axis, value }) => [axis, value]),
      [["opening.fill.model", "moving-only"]],
    );
    assert.match(findings[0]!.reason, /no measured part that its joints leave in place/);
  });
});

function inspect(): {
  context: IEnvironmentDraftContext;
  findings: IEnvironmentFinding[];
} {
  const findings: IEnvironmentFinding[] = [];
  return {
    findings,
    context: {
      model: (source) => {
        assert.ok(source.type === "compiled");
        return {
          model: source.model,
          bounds: {
            min: { x: 0, y: 0, z: 0 },
            max: { x: 0, y: 0, z: 0 },
          },
        };
      },
      report: (finding) => findings.push(finding),
    },
  };
}

function box(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
  const region = triangulateRegion(
    [
      { x: x[0], y: z[0] },
      { x: x[1], y: z[0] },
      { x: x[1], y: z[1] },
      { x: x[0], y: z[1] },
    ],
    [],
    id,
  );
  assert.ok(region.success);
  return layEnvironmentPlate(id, region.value, y[0], y[1] - y[0]);
}

function frame(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieTransform["rotation"],
): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

const PARTS = [
  box("left", [-0.5, -0.45], [0, 2.1], [-0.05, 0.05]),
  box("right", [0.45, 0.5], [0, 2.1], [-0.05, 0.05]),
  box("head", [-0.45, 0.45], [2, 2.1], [-0.05, 0.05]),
  box("leaf", [-0.45, 0.45], [0, 2], [0, 0.04]),
] as const;

const HINGE: IAutoMovieAffordance = {
  id: "hinge",
  kind: "hinge",
  frame: frame(-0.45, 0, 0, { x: 1, y: 0, z: 0, w: 0 }),
  extent: null,
  travel: 110,
  parts: ["leaf"],
};

const APERTURE: IAutoMovieAffordance = {
  id: "way",
  kind: "aperture",
  frame: frame(0.02, 0, 0, { x: 0, y: 0, z: 0, w: 1 }),
  extent: null,
  width: 0.86,
  height: 2,
};

const DOOR: IAutoMovieModel = {
  ...buildEnvironmentSolid("door", "door", { color: "#805030" }, PARTS),
  affordances: [HINGE, APERTURE],
};

const MODEL_FILL: IAutoMovieEnvironmentOpeningFillModel = {
  type: "model",
  model: { type: "compiled", model: DOOR },
  aperture: "way",
  joints: ["hinge"],
};

function shifted(model: IAutoMovieModel, x: number): IAutoMovieModel {
  const move = (value: IAutoMovieTransform): IAutoMovieTransform => ({
    ...value,
    translation: { ...value.translation, x: value.translation.x + x },
  });
  return {
    ...model,
    parts: model.parts.map((part) => ({
      ...part,
      transform: move(part.transform!),
    })),
    affordances: model.affordances!.map((affordance) => ({
      ...affordance,
      frame: move(affordance.frame),
    })),
  };
}

function withAperture(
  rest: Partial<Pick<IAutoMovieAffordance, "width" | "height">>,
): IAutoMovieModel {
  return {
    ...DOOR,
    affordances: [HINGE, { ...APERTURE, ...rest }],
  };
}

function overhanging(): IAutoMovieModel {
  const leaf = box("leaf", [-0.45, 0.8], [0, 2], [0, 0.04]);
  return {
    ...buildEnvironmentSolid("over", "over", { color: "#805030" }, [
      PARTS[0]!,
      PARTS[1]!,
      PARTS[2]!,
      leaf,
    ]),
    affordances: [HINGE, APERTURE],
  };
}

function movingOnly(): IAutoMovieModel {
  return {
    ...buildEnvironmentSolid("moving-only", "moving-only", { color: "#805030" }, [
      PARTS[3]!,
    ]),
    affordances: [HINGE, APERTURE],
  };
}
