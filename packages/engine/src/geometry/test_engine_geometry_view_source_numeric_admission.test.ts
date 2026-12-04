import {
  AutoMovieEngineViewJointedPath,
  AutoMovieEngineViewOutline,
  AutoMovieEngineViewOutlineRead,
  AutoMovieEngineViewParameter,
  AutoMovieEngineViewSectionField,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieResult,
  IAutoMovieViewJointedPath,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
  IAutoMovieViewSectionField,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Reject out-of-domain and unrepresentable View source arithmetic before
 * evaluating an outline, path or section. Preserve extreme limits, direction
 * and phase reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names source chart coordinates, axis lengths, section derivatives and outline controls, with admitted and refused cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual four Engine preparation owners and reads their diagnosed failures and independent geometry. Includes reversed bounds, zero and overflowing separations, a negative half length, span and arclength overflow, and phase wrapping.
 * @evidence contracts/development/testing.md#independent-expectations A 3–4–5 segment has direction [3/5, 4/5, 0]. Station distances 9 and 4 give root 3 and angle π/2 on an 8 mm span. A radius-8 circle with station radius slope 2 and curvature -1 has those same scalar derivatives at its cardinal phase. Two knots at (0,2) and (2,6) give a midpoint of 4 and slope 2.
 */
export function test_engine_geometry_view_source_numeric_admission(): void {
  const problems: string[] = [];
  function check(name: string, holds: boolean): void {
    if (!holds) problems.push(name);
  }
  function close(x: number, y: number): boolean {
    return Math.abs(x - y) <= 1e-12;
  }

  const root: IAutoMovieConstructionOutlineParameter = {
    type: "root",
    end: "bottom",
    pole: 0,
  };
  const angle: IAutoMovieConstructionOutlineParameter = {
    type: "angle",
    bottom: 0,
    top: 8,
  };
  const identity: IAutoMovieResult<
    IAutoMovieConstructionOutlineParameter | undefined
  > = AutoMovieEngineViewParameter.prepare(undefined);
  check(
    "identity map at finite station",
    identity.success &&
      identity.value === undefined &&
      AutoMovieEngineViewParameter.at(undefined, 4) === 4 &&
      AutoMovieEngineViewParameter.contains(undefined, 4),
  );
  const copied: IAutoMovieResult<
    IAutoMovieConstructionOutlineParameter | undefined
  > = AutoMovieEngineViewParameter.prepare(root);
  check(
    "copied root map and 9mm roundtrip",
    copied.success &&
      copied.value !== root &&
      AutoMovieEngineViewParameter.at(copied.value, 9) === 3 &&
      AutoMovieEngineViewParameter.station(copied.value, 3) === 9,
  );
  check(
    "angular midpoint, end and inverse",
    close(AutoMovieEngineViewParameter.at(angle, 4), Math.PI / 2) &&
      AutoMovieEngineViewParameter.at(angle, 8) === Math.PI &&
      close(AutoMovieEngineViewParameter.station(angle, Math.PI / 2), 4),
  );
  check(
    "top root retains sign and endpoint",
    AutoMovieEngineViewParameter.at({ ...root, end: "top", pole: 9 }, 0) === -3,
  );
  check(
    "reversed angle endpoints refused",
    !AutoMovieEngineViewParameter.prepare({ ...angle, top: -1 }).success,
  );
  check(
    "finite angle endpoints with unrepresentable span",
    !AutoMovieEngineViewParameter.prepare({
      ...angle,
      bottom: -Number.MAX_VALUE,
      top: Number.MAX_VALUE,
    }).success,
  );

  const straight: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
    AutoMovieEngineViewJointedPath.prepare(
      [
        [0, 0, 0],
        [3, 4, 0],
      ],
      [],
    );
  check(
    "3-4-5 physical length and direction",
    straight.success &&
      straight.value.lengths[0] === 5 &&
      close(straight.value.directions[0]![0], 3 / 5) &&
      close(straight.value.directions[0]![1], 4 / 5) &&
      straight.value.directions[0]![2] === 0,
  );
  for (const length of [Number.MIN_VALUE, Number.MAX_VALUE / 4]) {
    const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
      AutoMovieEngineViewJointedPath.prepare(
        [
          [0, 0, 0],
          [length, 0, 0],
        ],
        [],
      );
    check(
      "finite extreme axis length " + length,
      path.success &&
        path.value.lengths[0] === length &&
        close(path.value.directions[0]![0], 1),
    );
  }
  for (const end of [
    [0, 0, 0],
    [Number.MAX_VALUE, Number.MAX_VALUE, 0],
  ] as const) {
    const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
      AutoMovieEngineViewJointedPath.prepare([[0, 0, 0], [...end]], []);
    check(
      "unrepresentable centre separation " + end,
      !path.success && path.reason.includes("centres 0 and 1"),
    );
  }
  const badTurn: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
    AutoMovieEngineViewJointedPath.prepare(
      [
        [0, 0, 0],
        [20, 0, 0],
        [40, 0, 0],
      ],
      [-1],
    );
  check(
    "straight centre still needs a nonnegative authored turn half length",
    !badTurn.success && badTurn.reason.includes("at centre 1"),
  );
  const tooLong: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
    AutoMovieEngineViewJointedPath.prepare(
      [
        [0, 0, 0],
        [1e308, 0, 0],
        [1e308, 1e308, 0],
        [0, 1e308, 0],
      ],
      [1, 1],
    );
  check(
    "finite segments can overflow cumulative physical arclength",
    !tooLong.success && tooLong.reason.includes("arclength"),
  );

  type Jet = IAutoMovieViewSectionField.IStationJet;
  const extents: Jet[] = Array.from({ length: 4 }, () => [8, 2, -1]);
  const shoulders: Jet[] = Array.from({ length: 4 }, () => [
    Math.SQRT2 - 1,
    0,
    0,
  ]);
  const field = AutoMovieEngineViewSectionField.prepare(extents, shoulders);
  check("finite circular station derivatives admitted", field.success);
  if (field.success)
    for (const phi of [0, -2 * Math.PI, 2 * Math.PI]) {
      const read: IAutoMovieViewSectionField.IRead =
        AutoMovieEngineViewSectionField.read(field, phi);
      check(
        "periodic radius and its physical station derivatives " + phi,
        read.success &&
          read.value[0] === 8 &&
          read.value[1] === 2 &&
          read.value[3] === -1,
      );
    }

  const outline: IAutoMovieViewPart.IOutline = {
    knots: [
      { site: "first", station: 0, value: 2 },
      { site: "last", station: 2, value: 6 },
    ],
  };
  const source: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(outline);
  check("finite natural line admitted", source.success);
  if (source.success) {
    const line: IAutoMovieViewOutline.IOutline = source.value;
    const midpoint: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
      AutoMovieEngineViewOutlineRead.at(line, 1);
    const extension: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
      AutoMovieEngineViewOutlineRead.at(line, 3);
    check(
      "finite natural midpoint and first derivative",
      midpoint.success &&
        midpoint.value.value === 4 &&
        midpoint.value.stationJet?.[0] === 2,
    );
    check(
      "finite tangent extension and copied knots",
      extension.success &&
        extension.value.value === 8 &&
        line.knots !== outline.knots &&
        line.knots[0] !== outline.knots[0],
    );
  }
  const huge = Number.MAX_VALUE / 4;
  const cubic: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create({
      knots: [
        { site: "left", station: 0, value: huge },
        { site: "middle", station: 1, value: -huge },
        { site: "right", station: 2, value: huge },
      ],
    });
  check(
    "overflowed natural coefficients are refused",
    !cubic.success &&
      cubic.contract === "outline" &&
      cubic.detail.includes("unrepresentable"),
  );
  TestValidator.equals("finite View source admission", problems, []);
}
