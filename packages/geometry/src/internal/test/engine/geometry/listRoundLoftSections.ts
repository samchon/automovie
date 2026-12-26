import type { IAutoMovieLoftChain } from "../../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionBoundary } from "../../../../geometry/loft/IAutoMovieLoftSectionBoundary";
import type { IAutoMovieLoftSectionConnectSpanMixed } from "../../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionSourceBinding } from "../../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import type { IAutoMovieLoftSectionSourceFamily } from "../../../../geometry/loft/IAutoMovieLoftSectionSourceFamily";
import type { IAutoMovieLoftViewRead } from "../../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieLoftViewSource } from "../../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewOutline } from "../../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewSectionField } from "../../../../geometry/loft/IAutoMovieViewSectionField";
import { AutoMovieGeometryMath } from "../../../../math/algebra/AutoMovieGeometryMath";
import { create as createOutline } from "../../../curve/engineViewOutline/create";
import { create as createBridge } from "../../../loft/engineLoftSectionBoundary/create";
import { bind } from "../../../loft/engineLoftSectionSource/bind";
import type { IRoundLoftSection } from "./IRoundLoftSection";
import { requireGeometryValue } from "./requireGeometryValue";

/**
 * List one section for every law that can own a station, each a circle whose
 * centre and radius follow by hand.
 */
export function listRoundLoftSections(): IRoundLoftSection[] {
  const none: IRoundLoftSection["centre"] = [[0, 0], [0, 0], [0, 0]];
  const chain = (extra: Partial<IAutoMovieLoftChain>): IAutoMovieLoftChain => ({
    name: "round",
    basis: "spline",
    order: 1,
    rule: "polar",
    samples: 4,
    layers: [layer(0), layer(5), layer(10)],
    ...extra,
  });
  const ending = (field: IAutoMovieLoftSectionSourceFamily): IAutoMovieLoftChain =>
    chain({ layers: [layer(0), layer(5), { ...layer(10), sectionSource: bind(layer(10), field) }] });

  // A cone whose radius grows from 2 to 4 over the stations 0 to 10.
  const cone: IAutoMovieLoftViewSource.ISource = {
    kind: "view",
    extents: [line(2, 4), line(2, 4), line(-2, -4), line(-2, -4)],
    fullness: { kind: "shoulder", owner: line(ELLIPSE, ELLIPSE), departures: null },
    domain: [0, 10],
    caps: [],
  };

  // A basis of order one is a point: here x = 4 + 0.8 d + 0.16 d^2 and z = 1, at the distance d from station 10.
  const point: IAutoMovieLoftSectionSourceFamily = {
    kind: "basis",
    order: 1,
    rows: [[4, 1], [0.8, 0], [0.32, 0]],
  };
  const ended: IRoundLoftSection["centre"] = [[4, 1], [0.8, 0], [0.32, 0]];

  // The span between the stations 5 and 10 leaves a cylinder of radius 2 for the opposite law.
  const mixed = (basis: IAutoMovieLoftSectionConnectSpanMixed["basis"]): IAutoMovieLoftChain =>
    chain({
      sectionSpans: [{
        kind: "mixed",
        from: 5,
        to: 10,
        native: bridge([5, [2, 0, 0]], [10, [2, 0, 0]]),
        nativeEnd: "bottom",
        basis,
      }],
    });
  const toCone: IAutoMovieLoftChain = mixed(cone);
  const toPoint: IAutoMovieLoftChain = mixed(bind(layer(10), point));

  // The radius 2 exp(s / 10) has a straight logarithm, which a bridge keeps.
  const growing = (s: number): IAutoMovieViewSectionField.IStationJet => {
    const radius: number = 2 * AutoMovieGeometryMath.exp(s / 10);
    return [radius, radius / 10, radius / 100];
  };
  return [
    {
      name: "a native source",
      chain: chain({ nativeSource: { kind: "view", data: cone, rows: [0, 5, 10].map(remember) } }),
      station: 3,
      centre: none,
      radius: [2.6, 0.2, 0],
    },
    {
      name: "a native family on a layer",
      chain: ending({ kind: "native", inputs: circle([3, 0.3, -0.2]) }),
      station: 10,
      centre: none,
      radius: [3, 0.3, -0.2],
    },
    { name: "a basis on a layer", chain: ending(point), station: 10, centre: ended, radius: [0, 0, 0] },
    {
      name: "a native span",
      chain: chain({ sectionSpans: [{ kind: "native", law: bridge([0, growing(0)], [5, growing(5)]) }] }),
      station: 2.5,
      centre: none,
      radius: growing(2.5),
    },
    { name: "a mixed span at its native end", chain: toCone, station: 5, centre: none, radius: [2, 0, 0] },
    { name: "a mixed span at the end of a view", chain: toCone, station: 10, centre: none, radius: [4, 0.2, 0] },
    { name: "a mixed span at the end of a basis", chain: toPoint, station: 10, centre: ended, radius: [0, 0, 0] },
    // A quarter into the span of 5 the quintic share u^3 (10 - 15 u + 6 u^2) of the opposite law is 0.103515625,
    // its first derivative 30 u^2 (1 - u)^2 / 5 is 0.2109375 and its second 60 u (1 - u) (1 - 2 u) / 25 is 0.225.
    // The cone has the radius 3.25 there and the point stands at (3.25, 1), moving by -0.4 and bending by 0.32.
    {
      name: "a mixed span between a cylinder and a cone",
      chain: toCone,
      station: 6.25,
      centre: none,
      radius: [2.12939453125, 0.284375, 0.365625],
    },
    {
      name: "a mixed span between a cylinder and a point",
      chain: toPoint,
      station: 6.25,
      centre: [[0.33642578125, 0.103515625], [0.644140625, 0.2109375], [0.595625, 0.225]],
      radius: [1.79296875, -0.421875, -0.45],
    },
  ];
}

/** Shoulder with which a quarter is a quarter of an ellipse. */
const ELLIPSE: number = Math.SQRT2 - 1;

function layer(y: number): IAutoMovieLoftChain.ILayer {
  return { y, coefficients: [y, 1], slopes: [0, 0] };
}

function remember(y: number): IAutoMovieLoftSectionSourceBinding {
  return { station: y, value: [y, 1], slope: [0, 0], curvature: null, unavailable: null };
}

/** The straight outline from one value at station 0 to another at station 10. */
function line(from: number, to: number): IAutoMovieViewOutline.IOutline {
  return requireGeometryValue(createOutline({
    knots: [
      { site: "low", station: 0, value: from },
      { site: "high", station: 10, value: to },
    ],
  }));
}

function circle(radius: IAutoMovieViewSectionField.IStationJet): IAutoMovieLoftViewRead.IJets {
  return {
    extents: [0, 1, 2, 3].map(() => [...radius]),
    shoulders: [0, 1, 2, 3].map(() => [ELLIPSE, 0, 0]),
  };
}

function bridge(
  ...ends: [
    [number, IAutoMovieViewSectionField.IStationJet],
    [number, IAutoMovieViewSectionField.IStationJet],
  ]
): IAutoMovieLoftSectionBoundary.IBridge {
  const [first, last] = ends.map(([station, radius]) => ({ station, inputs: circle(radius) }));
  return requireGeometryValue(createBridge(first!, last!));
}
