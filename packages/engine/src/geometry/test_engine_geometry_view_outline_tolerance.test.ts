import {
  AutoMovieEngineViewOutline,
  AutoMovieEngineViewOutlineRead,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieConstructionOutlineRange,
  IAutoMovieResult,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Outline creation and `AutoMovieEngineViewOutlineRead.at` admit a
 * floating-point excess within the shared relative construction tolerance,
 * 5e-3 of the outline's own extent, and refuse a real excess.
 *
 * Scenarios:
 *
 * 1. Range [0, 100]: a knot of 100.1 (allowance 5e-3 x 100.1 = 0.5) is admitted;
 *    one of 101 is refused by `outline`, "outside its declared range".
 * 2. Finite top pole at station 2: a closing knot of -3.55e-15 is admitted and
 *    reads exactly 0 there; one of 0.5 against values of 10 (allowance 0.05) is
 *    refused by `pole knot`, "is not 0 at the pole station".
 * 3. Angle map over [0, 4] (allowance 0.02): station 4.004 reads the endpoint's
 *    value and parameter; station 4.1 "overflows inside the source parameter
 *    domain".
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names accepted relative scalar excess, pole closure and parameter-domain endpoint clamping or refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Constructs and reads outlines and an angle map both slightly and materially outside their declared bounds.
 * @evidence contracts/development/testing.md#independent-expectations A relative 5e−3 of the extent distinguishes 100.1 from 101 and 4.004 from 4.1. The finite pole's 0.05 allowance admits only the tiny negative offset.
 */
export function test_engine_geometry_view_outline_tolerance(): void {
  function outline(
    values: readonly number[],
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewPart.IOutline {
    return {
      knots: [0, 1, 2].map(
        (i: number): IAutoMovieViewPart.IKnot => ({
          site: `source.${i}`,
          station: parameter === undefined ? i : 2 * i,
          value: values[i]!,
        }),
      ),
      ...(parameter === undefined ? {} : { parameter }),
    };
  }
  function admitted(
    label: string,
    created: Created,
  ): IAutoMovieViewOutline.IOutline {
    if (!created.success) throw new Error(`${label}: ${created.detail}`);
    return created.value;
  }
  function refused(
    label: string,
    created: Created,
    contract: string,
    text: string,
  ): void {
    return TestValidator.predicate(
      label,
      !created.success &&
        created.contract === contract &&
        created.detail.includes(text),
    );
  }
  function read(
    source: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieViewOutline.IReading {
    const reading: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
      AutoMovieEngineViewOutlineRead.at(source, station);
    if (!reading.success) throw new Error(reading.reason);
    return reading.value;
  }
  const range: IAutoMovieConstructionOutlineRange = {
    minimum: 0,
    maximum: 100,
  };

  // 1.
  admitted(
    "range 100.1",
    AutoMovieEngineViewOutline.create({ ...outline([0, 50, 100.1]), range }),
  );
  refused(
    "range 101",
    AutoMovieEngineViewOutline.create({ ...outline([0, 50, 101]), range }),
    "outline",
    "outside its declared range",
  );

  // 2.
  const pole: IAutoMovieViewOutline.IOutline = admitted(
    "pole -3.55e-15",
    AutoMovieEngineViewOutline.create(
      outline([5, 10, -3.552713678800501e-15]),
      {
        top: 2,
      },
    ),
  );
  TestValidator.equals("pole reads 0", read(pole, 2).value, 0);
  refused(
    "pole 0.5",
    AutoMovieEngineViewOutline.create(outline([5, 10, 0.5]), { top: 2 }),
    "pole knot",
    "is not 0 at the pole station",
  );

  // 3.
  const angle: IAutoMovieViewOutline.IOutline = admitted(
    "angle",
    AutoMovieEngineViewOutline.create(
      outline([10, 11, 10], { type: "angle", bottom: 0, top: 4 }),
    ),
  );
  const end: IAutoMovieViewOutline.IReading = read(angle, 4);
  const near: IAutoMovieViewOutline.IReading = read(angle, 4.004);
  TestValidator.equals(
    "4.004 reads the endpoint",
    [near.value, near.parameter],
    [end.value, end.parameter],
  );
  const far: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
    AutoMovieEngineViewOutlineRead.at(angle, 4.1);
  TestValidator.predicate(
    "4.1 outside the domain",
    !far.success &&
      far.reason.includes("overflows inside the source parameter domain"),
  );
}

type Created = IAutoMovieViewOutline.IResult;
