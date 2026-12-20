import { AutoMovieCoreLoftPoint } from "@automovie/core";
import { AutoMovieGeometryMath, AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IHumanTrunkChartPoint } from "../port-loop/IHumanTrunkChartPoint";
import { buildHumanPortLoopFromOutline } from "../port-loop/buildHumanPortLoopFromOutline";
import type { IHumanAssemblySource } from "./IHumanAssemblySource";
import type { IHumanNeutralAssembly } from "./IHumanNeutralAssembly";
import { createHumanAssemblyChart } from "./createHumanAssemblyChart";
import type { placeHumanAssembly } from "./placeHumanAssembly";
import { resolveHumanPlacementFrame } from "./resolveHumanPlacementFrame";

/**
 * Reproject the attachment rails after a skeletal displacement.
 *
 * The straight trunk chart and reflection in the median plane are geometric.
 * Rail positions, chest radii and port margins are provisional measurements
 * and estimates supplied by the anatomical source. Native field edits use
 * their own fitted loops.
 */
export function refitHumanAssemblyRoots(
  input: IHumanAssemblySource,
  placed: ReturnType<typeof placeHumanAssembly>,
  params: IHumanBodyConstructionParams,
): IHumanNeutralAssembly["roots"] {
  const chart: (p: readonly number[]) => IHumanTrunkChartPoint =
    createHumanAssemblyChart(placed);
  const armpit: IHumanTrunkChartPoint = chart(placed.point("armpit"));
  return {
    arm: [armscye(1), armscye(-1)],
    breast: mammary(),
    nose: nasal(),
    ear: auricular(),
  };

  function armscye(side: 1 | -1): IAutoMovieConstructionPortLoop {
    const family: IAutoMovieHumanConicLoft.IFamily =
      side > 0
        ? placed.body.arm
        : AutoMovieHumanConicLoft.mirror(
            placed.body.arm,
            placed.body.arm.name + ".mirror",
          );
    const start: number = input.reference.body.arm.knots[0]!;
    const rails: readonly number[] = input.armRailsMm[side > 0 ? 0 : 1];
    const nearest: number = Math.min(...rails);
    const landing: number = params.bands.railMm.arm;
    if (!(nearest > 0 && nearest < landing && Number.isFinite(landing)))
      throw new Error("The arm rail must start between the exposed root and its landing");
    function past(mm: number): number {
      return placed.station(placed.body.arm.name, start + mm);
    }
    const along: (psi: number) => number =
      AutoMovieGeometryNaturalSpline.periodic(rails.map(past));
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [
        past(0),
        past(nearest / 2),
        past(landing),
        past(2 * landing),
        past(4 * landing),
      ],
    );
    if (loft.chain === null)
      throw new Error("the arm's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const behind: (psi: number) => number =
      AutoMovieGeometryNaturalSpline.periodic(
        rails.map((mm: number): number => (landing - mm) / (landing - nearest)),
      );
    const columns: number = params.bands.shoulderColumns;
    const {
      armscyeMarginMm,
      armpitDropMm,
      armpitRoundMm,
      armpitSinkMm,
    }: IHumanBodyConstructionParams["legacyPorts"] = params.legacyPorts;
    const outline: [number, number][] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): [number, number] => {
        const psi: number = (2 * Math.PI * j) / (4 * columns);
        const p: IHumanTrunkChartPoint = chart(
          humanCalibratedValue(AutoMovieCoreLoftPoint.point(chain, along(psi), psi)),
        );
        const floor: number =
          armpit.station -
          armpitDropMm -
          armpitSinkMm * Math.max(0, Math.min(1, behind(psi)));
        return [
          (p.station + floor + Math.hypot(p.station - floor, armpitRoundMm)) /
            2,
          Math.atan2(p.v, p.u),
        ];
      },
    );
    return buildHumanPortLoopFromOutline(
      outline,
      columns,
      armscyeMarginMm,
      armpit.v,
      side,
    );
  }

  function mammary(): IHumanNeutralAssembly["roots"]["breast"] {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body.breast;
    const first: number = family.knots[0]!;
    const rail: number = first + params.bands.railMm.breast;
    const layerMm: number = params.sampling.layerMm;
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, rail, first + 2 * layerMm, first + 4 * layerMm],
    );
    if (loft.chain === null)
      throw new Error("the breast's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const frame: IAutoMovieLoftSectionFrame =
      AutoMovieHumanConicLoft.axis(family).at(rail);
    const w: number[] = [0, 1, 2].map(
      (k: number): number => family.centres[1]![k]! - family.centres[0]![k]!,
    );
    const length: number = Math.hypot(w[0]!, w[1]!, w[2]!);
    const t: number[] = w.map((x: number): number => x / length);
    const y: AutoMovieVector3Tuple = resolveHumanPlacementFrame(
      "thorax",
      placed.frames,
    ).axes[1];
    const rise: number = t[0]! * y[0] + t[1]! * y[1] + t[2]! * y[2];
    const up: number[] = [
      y[0] - rise * t[0]!,
      y[1] - rise * t[1]!,
      y[2] - rise * t[2]!,
    ];
    const lateral: number[] = [
      t[1]! * up[2]! - t[2]! * up[1]!,
      t[2]! * up[0]! - t[0]! * up[2]!,
      t[0]! * up[1]! - t[1]! * up[0]!,
    ];
    const chest: (clock: number) => number =
      AutoMovieGeometryNaturalSpline.periodic([
        ...params.legacyPorts.breastChestMm,
      ]);
    const railAt: (t: number) => number[] = humanCalibratedSection(
      AutoMovieCoreLoftPoint.sampler(chain, rail),
    );
    const columns: number = params.bands.shoulderColumns;
    const ring: number[][] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): number[] => {
        const p: number[] = railAt((2 * Math.PI * j) / (4 * columns));
        const off: number[] = [0, 1, 2].map(
          (k: number): number => p[k]! - frame.origin[k]!,
        );
        const r: number = Math.hypot(off[0]!, off[1]!, off[2]!);
        const clock: number = Math.atan2(
          off[0]! * lateral[0]! + off[1]! * lateral[1]! + off[2]! * lateral[2]!,
          off[0]! * up[0]! + off[1]! * up[1]! + off[2]! * up[2]!,
        );
        const out: number = chest(clock < 0 ? clock + 2 * Math.PI : clock) / r;
        return [0, 1, 2].map(
          (k: number): number => frame.origin[k]! + off[k]! * out,
        );
      },
    );
    const seen: IHumanTrunkChartPoint[] = ring.map(chart);
    const radius: number =
      seen.reduce(
        (sum: number, p: IHumanTrunkChartPoint): number =>
          sum + Math.hypot(p.u, p.v),
        0,
      ) / seen.length;
    // Reflection preserves radius and station. Reversing phase and sense
    // together preserves the radial shares at every clock.
    const positive: IAutoMovieConstructionPortLoop = buildHumanPortLoopFromOutline(
      seen.map((p: IHumanTrunkChartPoint): [number, number] => [
        p.station,
        Math.atan2(p.v, p.u),
      ]),
      columns,
      0,
      radius,
      1,
    );
    return [
      positive,
      {
        ...positive,
        centre: { ...positive.centre, phase: -positive.centre.phase },
        semi: { ...positive.semi },
        ...(positive.shape !== undefined && { shape: [...positive.shape] }),
        sense: -1,
      },
    ];
  }

  function nasal(): IAutoMovieConstructionPortLoop {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body.nose;
    const first: number = family.knots[0]!;
    const along: (psi: number) => number =
      AutoMovieGeometryNaturalSpline.periodic(
        input.noseRailsMm.map((rail: number): number => first + rail),
      );
    const far: number = first + Math.max(...input.noseRailsMm);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, (first + far) / 2, far, far + params.sampling.layerMm],
    );
    if (loft.chain === null)
      throw new Error("the nose's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const columns: number = params.bands.noseColumns;
    const ring: IHumanTrunkChartPoint[] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): IHumanTrunkChartPoint => {
        const psi: number = (2 * Math.PI * j) / (4 * columns);
        return chart(
          humanCalibratedValue(
            AutoMovieCoreLoftPoint.point(chain, along(psi), psi),
          ),
        );
      },
    );
    const radius: number =
      ring.reduce(
        (sum: number, p: IHumanTrunkChartPoint): number =>
          sum + Math.hypot(p.u, p.v),
        0,
      ) / ring.length;
    const {
      noseMarginMm,
      noseSubnasalMm,
    }: IHumanBodyConstructionParams["legacyPorts"] = params.legacyPorts;
    return buildHumanPortLoopFromOutline(
      ring.map((p: IHumanTrunkChartPoint): [number, number] => [
        p.station,
        Math.atan2(p.v, p.u),
      ]),
      columns,
      (clock: number): number =>
        noseMarginMm + noseSubnasalMm * AutoMovieGeometryMath.pow(Math.max(0, -Math.cos(clock)), 6),
      radius,
      1,
    );
  }

  function auricular(): IHumanNeutralAssembly["roots"]["ear"] {
    function at(
      loop: IAutoMovieConstructionPortLoop,
    ): IAutoMovieConstructionPortLoop {
      const station: number = placed.station(
        placed.body.trunk.name,
        1000 * loop.centre.station,
      );
      return { ...loop, centre: { ...loop.centre, station: station / 1000 } };
    }
    const [left, right]: IHumanNeutralAssembly["roots"]["ear"] =
      input.reference.roots.ear;
    return [at(left), at(right)];
  }
}
