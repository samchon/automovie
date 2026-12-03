import type {
  IAutoMovieLoftSectionBoundary,
  IAutoMovieLoftSectionBoundaryControls,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineStationHermite } from "./AutoMovieEngineStationHermite";

/**
 * A continuation-owned native generating law on one changed station span.
 *
 * A source declaring touch offsets or quarter splits is a G1 conic chain
 * (`AutoMovieEngineViewChain`), whose phase reading is C1 with sided second
 * derivatives at its joins and whose inputs are more than these eight scalars;
 * it has no law here, and every entry refuses it by name rather than carrying
 * its four-quarter part alone.
 */
export namespace AutoMovieEngineLoftSectionBoundary {
  /** Define one changed span from actual effective native scalar endpoint2. */
  export function create(
    first: IAutoMovieLoftSectionBoundary.IEnd,
    last: IAutoMovieLoftSectionBoundary.IEnd,
  ): IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> {
    if (chained(first?.inputs) || chained(last?.inputs))
      return { success: false, reason: CHAIN };
    if (
      first === null ||
      first === undefined ||
      last === null ||
      last === undefined ||
      last.station <= first.station ||
      !valid(first.inputs) ||
      !valid(last.inputs)
    )
      return {
        success: false,
        reason:
          "A native continuation needs two increasing stations and actual positive extent/effective shoulder source2.",
      };
    const a: IAutoMovieLoftSectionBoundaryControls = transform(first.inputs);
    const b: IAutoMovieLoftSectionBoundaryControls = transform(last.inputs);
    if (!control(a) || !control(b))
      return {
        success: false,
        reason:
          "The native continuation's log/logit endpoint2 is not finitely representable.",
      };
    return {
      success: true,
      value: {
        kind: "native",
        ends: [
          { station: first.station, inputs: copy(first.inputs) },
          { station: last.station, inputs: copy(last.inputs) },
        ],
        controls: [a, b],
      },
    };
  }

  /**
   * Read the declared full scalar field, preserving its exact original
   * endpoints.
   */
  export function read(
    bridge: IAutoMovieLoftSectionBoundary.IBridge,
    station: number,
  ): IAutoMovieResult<IAutoMovieLoftViewRead.IJets> {
    const fault: string | null = admit(bridge, station);
    if (fault !== null) return { success: false, reason: fault };
    const [a, b]: readonly [
      IAutoMovieLoftSectionBoundary.IEnd,
      IAutoMovieLoftSectionBoundary.IEnd,
    ] = bridge.ends;
    if (station === a.station) return { success: true, value: copy(a.inputs) };
    if (station === b.station) return { success: true, value: copy(b.inputs) };
    const H: number = b.station - a.station;
    // The second station derivative scales by 1 / H^2, which a span this
    // narrow cannot hold in binary64.
    const square: number = H * H;
    const reciprocal: number = 1 / square;
    if (AutoMovieEngineMath.overflowsBinary64(reciprocal))
      return {
        success: false,
        reason:
          "The native continuation's physical second derivative is not representable over this span.",
      };
    const u: number = (station - a.station) / H;
    const rows: number[][] = [0, 1, 2].map((order: number): number[] =>
      AutoMovieEngineStationHermite.combine(
        bridge.controls[0],
        bridge.controls[1],
        AutoMovieEngineStationHermite.weights(u, H, order as 0 | 1 | 2, true),
      ),
    );
    const values: IAutoMovieViewSectionField.IStationJet[] = Array.from(
      { length: 8 },
      (_: unknown, q: number): IAutoMovieViewSectionField.IStationJet =>
        inverse([rows[0]![q]!, rows[1]![q]!, rows[2]![q]!], q < 4),
    );
    const inputs: IAutoMovieLoftViewRead.IJets = {
      extents: values.slice(0, 4),
      shoulders: values.slice(4),
    };
    return valid(inputs)
      ? { success: true, value: inputs }
      : {
          success: false,
          reason:
            "The native continuation's effective scalar2 overflows, underflows or reaches a shoulder boundary.",
        };
  }

  /** Evaluate only the value of an already declared boundary law. */
  export function values(
    bridge: IAutoMovieLoftSectionBoundary.IBridge,
    station: number,
  ): IAutoMovieResult<IAutoMovieLoftViewRead.IValues> {
    const fault: string | null = admit(bridge, station);
    if (fault !== null) return { success: false, reason: fault };
    const [a, b]: readonly [
      IAutoMovieLoftSectionBoundary.IEnd,
      IAutoMovieLoftSectionBoundary.IEnd,
    ] = bridge.ends;
    const endpoint: IAutoMovieLoftViewRead.IJets | null =
      station === a.station
        ? a.inputs
        : station === b.station
          ? b.inputs
          : null;
    if (endpoint !== null)
      return {
        success: true,
        value: {
          extents: endpoint.extents.map((jet: IAutoMovieViewSectionField.IStationJet): number => jet[0]),
          shoulders: endpoint.shoulders.map((jet: IAutoMovieViewSectionField.IStationJet): number => jet[0]),
        },
      };
    const H: number = b.station - a.station;
    const row: number[] = AutoMovieEngineStationHermite.combine(
      bridge.controls[0],
      bridge.controls[1],
      AutoMovieEngineStationHermite.weights(
        (station - a.station) / H,
        H,
        0,
        true,
      ),
    );
    const restored: number[] = row.map((v: number, q: number): number => {
      if (q < 4) return Math.exp(v);
      const t: number = Math.exp(-Math.abs(v));
      return v >= 0 ? 1 / (1 + t) : t / (1 + t);
    });
    if (
      !restored.every(
        (v: number, q: number): boolean => v > 0 && (q < 4 || v < 1),
      )
    )
      return {
        success: false,
        reason:
          "The native continuation value overflows, underflows or reaches a shoulder boundary.",
      };
    return {
      success: true,
      value: { extents: restored.slice(0, 4), shoulders: restored.slice(4) },
    };
  }

  /**
   * Re-express source2 for opposite chart direction, once before native
   * preparation.
   */
  export function orient(
    inputs: IAutoMovieLoftViewRead.IJets,
    sign: 1 | -1,
  ): IAutoMovieLoftViewRead.IJets {
    if (chained(inputs)) throw new Error(CHAIN);
    if (!valid(inputs) || (sign !== 1 && sign !== -1))
      throw new Error(
        "A native endpoint reflection needs actual scalar2 and a direction sign of 1 or -1.",
      );
    if (sign === 1) return copy(inputs);
    function change(jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet {
      return [jet[0], -jet[1], jet[2]];
    }
    return {
      extents: [0, 3, 2, 1].map(
        (q: number): IAutoMovieViewSectionField.IStationJet =>
          change(inputs.extents[q]!),
      ),
      shoulders: [3, 2, 1, 0].map(
        (q: number): IAutoMovieViewSectionField.IStationJet =>
          change(inputs.shoulders[q]!),
      ),
    };
  }
}

/*
 * The refusal of a chain source at a boundary.
 */
const CHAIN: string =
  "A touch-offset or split-quarter source is a G1 conic chain, phase C1 with sided second derivatives at its joins; it has no eight-scalar boundary law.";

/*
 * Inputs declaring touch offsets or splits belong to a chain.
 */
function chained(
  inputs: IAutoMovieLoftViewRead.IJets | null | undefined,
): boolean {
  return (
    inputs !== null &&
    inputs !== undefined &&
    (inputs.touch !== undefined ||
      inputs.splits !== undefined ||
      inputs.pieces !== undefined)
  );
}

/*
 * Validate the explicit generating-law coefficients without evaluating a
 * requested derivative.
 */
function admit(
  bridge: IAutoMovieLoftSectionBoundary.IBridge,
  station: number,
): string | null {
  if (
    bridge === null ||
    bridge === undefined ||
    bridge.kind !== "native" ||
    bridge.ends.length !== 2 ||
    bridge.controls.length !== 2
  )
    return "The present native continuation law is malformed.";
  const [a, b]: readonly [
    IAutoMovieLoftSectionBoundary.IEnd,
    IAutoMovieLoftSectionBoundary.IEnd,
  ] = bridge.ends;
  if (
    a === null ||
    a === undefined ||
    b === null ||
    b === undefined ||
    !valid(a.inputs) ||
    !valid(b.inputs) ||
    !control(bridge.controls[0]) ||
    !control(bridge.controls[1]) ||
    b.station <= a.station ||
    station < a.station ||
    station > b.station
  )
    return "The native continuation has malformed endpoint data or an outside station.";
  if (
    !matches(a.inputs, bridge.controls[0]) ||
    !matches(b.inputs, bridge.controls[1])
  )
    return "The native continuation's transformed controls differ from its exact source endpoints.";
  return null;
}

/*
 * Actual scalar2 admission is distinct from value-only source availability; a
 * chain's inputs are not eight scalars.
 */
function valid(inputs: IAutoMovieLoftViewRead.IJets): boolean {
  return (
    inputs !== null &&
    inputs !== undefined &&
    !chained(inputs) &&
    inputs.extents.length === 4 &&
    inputs.shoulders.length === 4 &&
    [...inputs.extents, ...inputs.shoulders].every(
      (jet: IAutoMovieViewSectionField.IStationJet, q: number): boolean =>
        jet.length === 3 && jet[0] > 0 && (q < 4 || jet[0] < 1),
    )
  );
}

/*
 * Complete fixed-size transformed rows cannot silently select another
 * interpolation law.
 */
function control(value: IAutoMovieLoftSectionBoundaryControls): boolean {
  return (
    value !== null &&
    value !== undefined &&
    [value.value, value.slope, value.curvature].every(
      (row: number[]): boolean => row.length === 8,
    )
  );
}

/*
 * Explicit value copies retain the same exact endpoint/control relation.
 */
function matches(
  inputs: IAutoMovieLoftViewRead.IJets,
  controls: IAutoMovieLoftSectionBoundaryControls,
): boolean {
  const expected: IAutoMovieLoftSectionBoundaryControls = transform(inputs);
  return expected.value.every(
    (v: number, q: number): boolean =>
      v === controls.value[q] &&
      expected.slope[q] === controls.slope[q] &&
      expected.curvature[q] === controls.curvature[q],
  );
}

/*
 * The original exact endpoint data is never replaced by inverse-transform
 * rounding.
 */
function copy(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
    shoulders: inputs.shoulders.map(
      (jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
  };
}

/*
 * Log and logit chain rules use actual physical endpoint derivatives.
 */
function transform(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftSectionBoundaryControls {
  const jets: IAutoMovieViewSectionField.IStationJet[] = [...inputs.extents, ...inputs.shoulders].map(
    (jet: IAutoMovieViewSectionField.IStationJet, q: number): IAutoMovieViewSectionField.IStationJet => {
      const [v, first, second]: IAutoMovieViewSectionField.IStationJet = jet;
      if (q < 4) {
        const slope: number = first / v;
        return [Math.log(v), slope, second / v - slope * slope];
      }
      const slope: number = first / v / (1 - v);
      return [
        Math.log(v) - Math.log1p(-v),
        slope,
        second / v / (1 - v) + (2 * v - 1) * slope * slope,
      ];
    },
  );
  return {
    value: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[0],
    ),
    slope: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[1],
    ),
    curvature: jets.map(
      (jet: IAutoMovieViewSectionField.IStationJet): number => jet[2],
    ),
  };
}

/*
 * A stable logistic complement is computed directly rather than by subtracting
 * a rounded one.
 */
function inverse(jet: IAutoMovieViewSectionField.IStationJet, extent: boolean): IAutoMovieViewSectionField.IStationJet {
  if (extent) {
    const value: number = Math.exp(jet[0]);
    return [value, value * jet[1], value * (jet[2] + jet[1] * jet[1])];
  }
  const t: number = Math.exp(-Math.abs(jet[0]));
  const value: number = jet[0] >= 0 ? 1 / (1 + t) : t / (1 + t);
  const complement: number = jet[0] >= 0 ? t / (1 + t) : 1 / (1 + t);
  const factor: number = value * complement;
  return [
    value,
    factor * jet[1],
    factor * (jet[2] + (complement - value) * jet[1] * jet[1]),
  ];
}
