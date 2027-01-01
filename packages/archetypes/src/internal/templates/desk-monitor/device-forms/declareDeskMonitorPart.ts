import { DESK_MONITOR_REFERENCE } from "./DESK_MONITOR_REFERENCE";
import { MONITOR_BUILD } from "../desk-monitor/MONITOR_BUILD";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDeskMonitor } from "../../../../templates/props/AutoMovieArchetypeDeskMonitor";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

type Measure = IObjectPart.Measure;

/** The fewest panels a monitor shows a picture on. */
const PANELS: number = 1;

/**
 * A monitor facing `+Z` on its stand: the base, a sleeve, the column that slides in it, and the
 * head that nods on the column with every panel. Each panel has its own screen, grip, button
 * and socket, counted from `+X`.
 */
export function declareDeskMonitorPart(
  params: AutoMovieArchetypeDeskMonitor.IPartParams = {},
): IAutoMoviePartAssembly {
  const references: typeof AutoMovieArchetypeDeskMonitor.REFERENCE = DESK_MONITOR_REFERENCE;
  const build: AutoMovieArchetypeDeskMonitor.IBuild = { ...MONITOR_BUILD, ...params.build };
  const kind: AutoMovieArchetypeDeskMonitor.Kind = params.kind ?? "single";
  const { screenGap } = references.dualStand;
  const { size, kg } = ownSizes(
    { screenGap, ...references[kind] } as Readonly<
      Record<AutoMovieArchetypeDeskMonitor.Dimension, number>
    >,
    params,
    [params.panels, params.build],
  );
  const { panelWidth, panelHeight, panelThickness, bezel, columnWidth, buttonDiameter } = size;
  const { panel, edge } = build;
  const count: number = params.panels ?? (kind === "single" ? 1 : 2);

  const minus = (left: Measure, right: Measure): Measure => difference<string>(left, right);
  const plus = (left: Measure, right: Measure): Measure => sum<string>(left, right);
  const half = (value: Measure): Measure => scaled<string>(0.5, value);
  const ofColumn = (share: Measure): Measure => scaled<string>(share, columnWidth);

  const middle: Measure = plus(size.baseThickness, size.standHeight);
  const pitch: Measure = plus(panelWidth, size.screenGap);
  const [side, rise] = [half(panelWidth), half(panelHeight)] as const;
  /** The depth of a place before the back of the panels, as a share of their thickness. */
  const at = (share: Measure): Measure => plus(columnWidth, scaled<string>(share, panelThickness));
  const screen: Measure[] = [
    minus(panelWidth, scaled<string>(2, bezel)),
    minus(panelHeight, scaled<string>(2, bezel)),
  ];
  const cap: Measure = scaled<string>(build.cap, buttonDiameter);

  const pieces: Record<string, IObjectPart.IPiece> = {
    base: boxPiece([size.baseWidth, size.baseThickness, size.baseDepth], {
      matter: "steel",
      at: [0, half(size.baseThickness), 0],
      bevel: scaled<string>(edge.base, size.baseThickness),
    }),
    sleeve: rodPiece(half(columnWidth), size.sleeveHeight, {
      matter: "aluminium",
      at: [0, plus(size.baseThickness, half(size.sleeveHeight)), 0],
      bore: ofColumn(half(build.bore)),
    }),
    column: rodPiece(ofColumn(half(build.column)), size.standHeight, {
      matter: "aluminium",
      on: "height",
      at: [0, plus(size.baseThickness, half(size.standHeight)), 0],
    }),
    tiltHead: boxPiece([ofColumn(build.head.width), ofColumn(build.head.height), columnWidth], {
      matter: "plastic",
      on: "tilt",
      at: [0, middle, half(columnWidth)],
      bevel: ofColumn(edge.head),
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {
    height: { type: "slide", range: [0, size.columnTravel], at: [0, middle, 0] },
    tilt: {
      type: "hinge",
      range: [scaled<string>(-1, size.tiltBack), size.tiltForward],
      at: [0, middle, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "height",
    },
  };
  const sites: Record<string, IObjectPart.ISite> = {
    baseSupport: {
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "rectangle", width: size.baseWidth, depth: size.baseDepth },
      matter: "steel",
    },
  };
  const crossbar = boxPiece(
    [scaled<string>(difference<never>(count, 1), pitch), ofColumn(build.bar.height), ofColumn(build.bar.depth)],
    {
      matter: "aluminium",
      on: "tilt",
      at: [0, middle, ofColumn(minus(1, half(build.bar.depth)))],
      bevel: ofColumn(edge.bar),
    },
  );
  const offset = (index: Measure): Measure =>
    scaled<string>(minus(half(minus(count, 1)), index), pitch);
  const screenGroup = (
    named: (name: string) => string,
    x: Measure,
  ): IObjectPart.IGroupBody => {
    const pieces: Record<string, IObjectPart.IPiece> = {};
    const moves: Record<string, IObjectPart.IMove> = {};
    const sites: Record<string, IObjectPart.ISite> = {};
    const ports: Record<string, IObjectPart.IPort> = {};
    /** A piece before the housing's back, between two shares of the panel's thickness. */
    const layer = (
      size2: readonly [Measure, Measure],
      from: Measure,
      to: Measure,
      matter: IObjectPart.Matter,
      dx: Measure = 0,
      dy: Measure = 0,
    ): IObjectPart.IPiece =>
      boxPiece([size2[0], size2[1], scaled<string>(minus(to, from), panelThickness)], {
        matter,
        on: "tilt",
        at: [plus(x, dx), plus(middle, dy), at(half(plus(from, to)))],
      });
    const [dx, dy] = [minus(side, half(bezel)), minus(rise, half(bezel))] as const;
    pieces[named("panel")] = layer([panelWidth, panelHeight], 0, panel.back, "plastic");
    pieces[named("glass")] = layer(
      [screen[0]!, screen[1]!],
      panel.back,
      plus(panel.back, panel.glass),
      "glass",
    );
    for (const sign of [1, -1]) {
      const name: string = sign > 0 ? "" : "Opposite";
      pieces[`${named("rail")}${name}`] = layer(
        [panelWidth, bezel], panel.back, 1, "plastic", 0, scaled<string>(sign, dy),
      );
      pieces[`${named("stile")}${name}`] = layer(
        [bezel, screen[1]!], panel.back, 1, "plastic", scaled<string>(sign, dx),
      );
    }

    const button: IObjectPart.Point = [
      plus(x, scaled<string>(build.button, panelWidth)),
      minus(minus(middle, rise), cap),
      at(0.5),
    ];
    pieces[named("powerCap")] = rodPiece(half(buttonDiameter), cap, {
      matter: "plastic",
      on: named("powerButton"),
      at: [button[0], plus(button[1], half(cap)), button[2]],
    });
    moves[named("powerButton")] = {
      type: "slide",
      range: [0, size.buttonTravel],
      at: button,
      on: "tilt",
    };
    sites[named("powerButtonPush")] = {
      at: button,
      turn: OBJECT_TURNS.Y_TO_NEG_Y,
      surface: { type: "round", radius: half(buttonDiameter) },
      matter: "plastic",
      on: named("powerButton"),
    };
    sites[named("face")] = {
      at: [x, middle, at(plus(panel.back, panel.glass))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "rectangle", width: screen[0]!, depth: screen[1]! },
      matter: "glass",
      on: "tilt",
    };
    sites[named("bezelGrip")] = bodyGrip(
      [x, plus(middle, rise), at(0.5)], "x+y", panelWidth, half(panelThickness),
      { matter: "plastic", on: "tilt" },
    );
    const inlet: IObjectPart.IPort = {
      at: [x, minus(middle, scaled<string>(build.inlet, panelHeight)), at(0)],
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      on: "tilt",
    };
    ports[named("powerInlet")] = inlet;
    sites[named("powerInlet")] = { ...inlet, surface: { type: "point" } };
    return { pieces, moves, sites, ports };
  };
  const panels = { name: "panels", value: count, least: PANELS, reason: "The stand carries a panel." };
  const row = AutoMovieArchetypeMeasure.gt<never>(count, 1);
  const second = screenGroup((name) => `second${name[0]!.toUpperCase()}${name.slice(1)}`, offset(1));
  return declareObjectPart({
    kg,
    pieces,
    moves,
    sites,
    groups: [{
      index: "head",
      count: panels,
      enabled: difference<never>(1, row),
      atFirst: screenGroup((name) => name, 0),
    }, {
      index: "head",
      count: panels,
      enabled: row,
      atFirst: screenGroup((name) => name, offset(0)),
      atSecond: {
        ...second,
        pieces: { crossbar, ...second.pieces },
        groups: [{
          index: "panel",
          count: panels,
          first: 3,
          extra: -2,
          each: screenGroup((name) => `${name}{panel}`, offset({ dimension: "{panel.previous}" })),
        }],
      },
    }],
  });
}
