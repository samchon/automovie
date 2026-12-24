import { AutoMovieArchetypeTabletopSocialProps } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionManner,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanCraft as Craft,
  AutoMovieMotionHumanPlay as Play,
  AutoMovieMotionHumanProduction as Production,
} from "@automovie/motions";

import type { MotionInventory } from "../../motions/package/MotionInventory";

/**
 * Saved work at an easel, a wheel, a stand, a bench and a film set, and saved table games.
 *
 * Each of these was one action with a mode. Every mode is an action of its own now, and
 * the marks, strokes and dips are passes over a surface. A saved record is stated in the
 * present form: at the same places, with the same counts and seconds.
 */
export namespace SavedWorkMotions {
  /** A saved record in its present form, with the present names of instants that changed. */
  export interface IResolved {
    readonly action: MotionInventory.IActionEntry;
    readonly instants?: Readonly<Record<string, string>>;
  }

  /**
   * State a saved record of earlier work or of an earlier game in its present form.
   *
   * @param name The name of the saved action.
   * @param params Its inputs, as the address carries them.
   * @returns The present action, or null when the name is no earlier work.
   */
  export function resolve(name: string, params: object): IResolved | null {
    return RESOLVERS.get(name)?.(params) ?? null;
  }

  interface ISaved {
    readonly manner?: IAutoMovieMotionManner;
  }

  /** A place on a canvas: metres to the right and up. */
  interface ICanvasPoint {
    readonly x: number;
    readonly up: number;
  }

  interface ISavedPaint extends ISaved {
    readonly easel: string;
    readonly brush: string;
    readonly hand: AutoMovieHumanSide;
    readonly palette?: {
      readonly prop: string;
      readonly at: Craft.IHeldAt["at"];
      readonly dip: {
        readonly x: number;
        readonly z: number;
        readonly radius: number;
        readonly turns: number;
        readonly seconds: number;
        readonly attitude: Craft.IAttitude;
      };
      readonly before: "each" | "first";
    };
    readonly strokes: readonly {
      readonly style:
        | { readonly type: "dab"; readonly taps: number; readonly lift: number }
        | { readonly type: "sweep" }
        | { readonly type: "detail"; readonly brace: ICanvasPoint };
      readonly from: ICanvasPoint;
      readonly to: ICanvasPoint;
      readonly seconds: number;
    }[];
    readonly attitude: Craft.IAttitude;
    readonly clear: number;
    readonly appraise?: {
      readonly first: AutoMovieHumanSide;
      readonly back: number;
      readonly lift: number;
      readonly tilt: number;
      readonly pace: Readonly<Record<"step" | "look", number>>;
    };
    readonly pace: Readonly<Record<"dip" | "approach" | "clear" | "withdraw", number>>;
  }

  interface ISavedThrow extends ISaved {
    readonly mode: "wheelThrow";
    readonly wheel: string;
    readonly rim: IAutoMovieMotionFrameTarget;
    readonly passes: readonly {
      readonly stage: string;
      readonly seconds: number;
      readonly turns: number;
      readonly raise?: number;
      readonly hands: Craft.IClayPass["hands"];
    }[];
    readonly brace: boolean;
    readonly body?: Craft.IThrowClay["body"];
    readonly between: Readonly<Record<"approach" | "change" | "withdraw", { readonly seconds: number; readonly turns: number }>>;
  }

  interface ISavedMarks extends ISaved {
    readonly mode: "tabletopSculpt";
    readonly stand: string;
    readonly hand: AutoMovieHumanSide;
    readonly with:
      | { readonly type: "tool"; readonly prop: string }
      | { readonly type: "digit"; readonly surface: IAutoMovieMotionHumanHand.Surface };
    readonly marks: readonly {
      readonly on: IAutoMovieMotionFrameTarget;
      readonly from: IWoodPoint;
      readonly to: IWoodPoint;
      readonly bulge: number;
      readonly attitude: Craft.IAttitude;
      readonly seconds: number;
      readonly turn?: number;
    }[];
    readonly clear: number;
    readonly body?: Craft.IThrowClay["body"];
    readonly pace: Readonly<Record<"approach" | "clear" | "withdraw", number>>;
  }

  interface IWoodPoint {
    readonly x: number;
    readonly z: number;
  }

  interface ISavedSaw extends ISaved {
    readonly mode: "saw";
    readonly saw: string;
    readonly hand: AutoMovieHumanSide;
    readonly cut: IAutoMovieMotionFrameTarget;
    readonly angle: number;
    readonly stroke: { readonly back: number; readonly out: number };
    readonly depth: number;
    readonly strokes: number;
    readonly steady: IAutoMovieMotionFrameTarget;
    readonly stance?: { readonly foot: AutoMovieHumanSide; readonly back: number; readonly lift: number };
    readonly body?: Craft.IThrowClay["body"];
    readonly pace: Readonly<Record<"approach" | "saw" | "withdraw", number>>;
  }

  interface ISavedSand extends ISaved {
    readonly mode: "sand";
    readonly block: string;
    readonly hand: AutoMovieHumanSide;
    readonly on: IAutoMovieMotionFrameTarget;
    readonly from: IWoodPoint;
    readonly to: IWoodPoint;
    readonly strokes: number;
    readonly steady?: IAutoMovieMotionFrameTarget;
    readonly sweep?: Readonly<Record<"from" | "to", IAutoMovieMotionFrameTarget>>;
    readonly body?: Craft.IThrowClay["body"];
    readonly pace: Readonly<Record<"approach" | "sand" | "turn" | "sweep" | "withdraw", number>>;
  }

  interface ISavedMeasure extends Craft.IMeasureByTape {
    readonly mode: "measure";
  }

  type ISavedBoardMove =
    | (Play.IPieceMove & { readonly type: "piece" })
    | (Play.IDiceRoll & { readonly type: "dice" });

  type ISavedCardWork =
    | (Omit<Play.IRiffle, "draws" | "corners"> & { readonly type: "riffle"; readonly thumb: object })
    | (Play.IOverhand & { readonly type: "overhand" })
    | (Omit<Play.ISquareDeck, "holds"> & { readonly type: "squareDeck"; readonly apart: number })
    | (Play.IFanCards & { readonly type: "fan" });

  type ISavedGear =
    | (Omit<Production.IClap, "body"> & { readonly type: "clapperboard" })
    | (Production.IBoom & { readonly type: "boomMic" })
    | (Production.ICamera & { readonly type: "tripodCamera" });

  const RESOLVERS: ReadonlyMap<string, (params: object) => IResolved> = new Map<string, (params: object) => IResolved>([
    ["paintAtEasel", (params) => painted(params as ISavedPaint)],
    ["sculptClay", (params) => {
      const saved = params as ISavedThrow | ISavedMarks;
      return saved.mode === "wheelThrow" ? thrown(saved) : marked(saved);
    }],
    ["woodworkSawSandMeasure", (params) => {
      const saved = params as ISavedSaw | ISavedSand | ISavedMeasure;
      switch (saved.mode) {
        case "saw":
          return sawn(saved);
        case "sand":
          return sanded(saved);
        case "measure": {
          const { mode: _mode, ...present } = saved;
          return { action: { name: "measureByTape", params: present } };
        }
      }
    }],
    ["boardGameMove", (params) => {
      const saved = params as ISavedBoardMove;
      if (saved.type === "piece") {
        const { type: _type, ...present } = saved;
        return { action: { name: "movePiece", params: present } };
      }
      const { type: _type, ...present } = saved;
      return { action: { name: "rollDice", params: present } };
    }],
    ["shuffleAndFanCards", (params) => carded(params as ISavedCardWork)],
    ["operateFilmGear", (params) => filmed(params as ISavedGear)],
  ]);

  function painted(saved: ISavedPaint): IResolved {
    const { easel, brush, hand, palette, strokes, attitude, clear, appraise, pace, manner } = saved;
    const canvas: IAutoMovieMotionFrameTarget = { type: "site", entity: easel, site: "canvas" };
    const paint: IAutoMovieMotionFrameTarget | undefined =
      palette === undefined ? undefined : { type: "site", entity: palette.prop, site: "face" };
    const last: string = `stroke${strokes.length}Clear`;
    const passes: Craft.IPass[] = [];
    // The eyes are on the paint while it is taken and on the canvas for the rest.
    const looks: { target: IAutoMovieMotionFrameTarget; from: string }[] = [];
    for (const [i, { style, from, to, seconds }] of strokes.entries()) {
      const name: string = `stroke${i + 1}`;
      const before: string = i === 0 ? "start" : `stroke${i}Clear`;
      if (palette !== undefined && paint !== undefined && (i === 0 || palette.before === "each")) {
        passes.push({
          name: `dip${i + 1}`, on: paint, approach: pace.dip, attitude: palette.dip.attitude, path: circled(palette.dip),
        });
        looks.push({ target: paint, from: before }, { target: canvas, from: `dip${i + 1}Left` });
      } else if (i === 0) looks.push({ target: canvas, from: before });
      const start = { x: from.x, z: from.up };
      const end = { x: to.x, z: to.up };
      passes.push({
        name, on: canvas, approach: pace.approach, attitude,
        path: style.type === "dab"
          ? dabbed(start, end, style.taps, style.lift, seconds)
          : { type: "through", from: start, ways: [{ to: end, seconds }] },
        clear: { metres: clear, seconds: pace.clear },
        ...(style.type === "detail" ? { brace: { digit: "littleTip", at: { x: style.brace.x, z: style.brace.up } } } : {}),
      });
    }
    return {
      action: {
        name: "workSurface",
        params: {
          hand, by: { type: "tool", prop: brush, site: "tip" }, passes, withdraw: pace.withdraw,
          ...(palette === undefined ? {} : {
            other: { type: "held", prop: palette.prop, site: "face", at: palette.at, level: true },
          }),
          looks: looks.map((look, i) => ({
            ...look, until: looks[i + 1]?.from ?? (appraise === undefined ? last : "returned"),
          })),
          ...(appraise === undefined ? {} : appraised(appraise)),
          ...mannered(manner),
        },
      },
    };
  }

  /** Two steps back, a look with the head tilted, and forward again with the foot that went last first. */
  function appraised(
    { first, back, lift, tilt, pace }: NonNullable<ISavedPaint["appraise"]>,
  ): Pick<Craft.IWorkSurface, "moments" | "tilt" | "steps"> {
    const second: AutoMovieHumanSide = other(first);
    return {
      moments: [
        { name: "backing", seconds: pace.step }, { name: "backed", seconds: pace.step },
        { name: "appraising", seconds: pace.look },
        { name: "returning", seconds: pace.step }, { name: "returned", seconds: pace.step },
      ],
      tilt: { degrees: tilt, start: "backed", reached: "appraising", leave: "returning", end: "returned" },
      steps: {
        lift,
        falls: [
          { foot: first, ahead: -back, leave: "backing", land: "backed" },
          { foot: second, ahead: -back, leave: "backed", land: "appraising" },
          { foot: second, ahead: 0, leave: "returning", land: "returned" },
          { foot: first, ahead: 0, leave: "returned", land: "end" },
        ],
      },
    };
  }

  /** Round in the paint by quarters of a circle, from its +Z side to its +X side. */
  function circled({ x, z, radius, turns, seconds }: NonNullable<ISavedPaint["palette"]>["dip"]): Craft.IThrough {
    const quarters: number = Math.max(1, Math.round(4 * turns));
    const place = (quarter: number): Craft.IPlace => {
      const [aside, ahead] = QUARTERS[quarter % 4]!;
      return { x: x + aside * radius, z: z + ahead * radius };
    };
    return {
      type: "through", from: place(0),
      ways: Array.from({ length: quarters }, (_, i) => ({ to: place(i + 1), seconds: seconds / quarters })),
    };
  }

  const QUARTERS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;

  /** Down onto the canvas and off it again once a tap, on the way from the first place to the last. */
  function dabbed(from: IWoodPoint, to: IWoodPoint, taps: number, lift: number, seconds: number): Craft.IThrough {
    const halves: number = 2 * taps;
    const place = (half: number): Craft.IPlace => ({
      x: from.x + (to.x - from.x) * half / halves,
      y: half % 2 === 0 ? lift : 0,
      z: from.z + (to.z - from.z) * half / halves,
    });
    return {
      type: "through", from: place(0),
      ways: Array.from({ length: halves }, (_, i) => ({ to: place(i + 1), seconds: seconds / halves })),
    };
  }

  function thrown({ wheel, rim, passes, brace, body, between, manner }: ISavedThrow): IResolved {
    const names: readonly string[] = passes.map(({ stage }, i) => `${stage}${i + 1}`);
    // The wheel turns on through every pass, so its angle is counted past full turns.
    let angle: number = 360 * between.approach.turns;
    let raised: number = 0;
    const spin: Craft.IThrowClay["drives"][number]["keys"][number][] = [
      { time: "start", travel: 0 }, { time: names[0]!, travel: angle },
    ];
    const wall: Craft.IThrowClay["drives"][number]["keys"][number][] = [{ time: names[0]!, travel: 0, stop: true }];
    for (const [i, { turns, raise = 0 }] of passes.entries()) {
      const next: string | undefined = names[i + 1];
      const done: string = `${names[i]!}Done`;
      angle += 360 * turns;
      raised += raise;
      spin.push({ time: done, travel: angle });
      wall.push({ time: done, travel: raised, stop: true });
      angle += 360 * (next === undefined ? between.withdraw : between.change).turns;
      spin.push({ time: next ?? "end", travel: angle });
      if (next !== undefined) wall.push({ time: next, travel: raised, stop: true });
    }
    return {
      action: {
        name: "throwClay",
        params: {
          axis: { type: "root", entity: wheel }, rim, brace, withdraw: between.withdraw.seconds,
          passes: passes.map(({ seconds, hands }, i) => ({
            name: names[i]!, seconds, hands, approach: (i === 0 ? between.approach : between.change).seconds,
          })),
          drives: [
            { prop: wheel, articulation: "head", keys: spin },
            ...(passes.some(({ raise }) => raise !== undefined) ? [{ prop: wheel, articulation: "raise", keys: wall }] : []),
          ],
          ...(body === undefined ? {} : { body }),
          ...mannered(manner),
        },
      },
    };
  }

  function marked({ stand, hand, with: by, marks, clear, body, pace, manner }: ISavedMarks): IResolved {
    let angle: number = 0;
    const keys: Craft.ITurned["keys"][number][] = [{ time: "mark1", travel: 0, stop: true }];
    for (const [i, { turn = 0 }] of marks.slice(0, -1).entries()) {
      keys.push({ time: `mark${i + 1}Clear`, travel: angle, stop: true });
      angle += turn;
      keys.push({ time: `mark${i + 2}`, travel: angle, stop: true });
    }
    return {
      action: {
        name: "workSurface",
        params: {
          hand,
          by: by.type === "tool" ? { type: "tool", prop: by.prop, site: "tip" } : { type: "hand", surface: by.surface },
          passes: marks.map(({ on, from, to, bulge, attitude, seconds }, i) => ({
            name: `mark${i + 1}`, on, attitude, approach: pace.approach, clear: { metres: clear, seconds: pace.clear },
            path: {
              type: "through", from,
              // The clay is highest halfway along the mark.
              ways: bulge === 0 ? [{ to, seconds }] : [
                { to: { x: (from.x + to.x) / 2, y: bulge, z: (from.z + to.z) / 2 }, seconds: seconds / 2 }, { to, seconds: seconds / 2 },
              ],
            },
          })),
          withdraw: pace.withdraw,
          other: { type: "turned", prop: stand, articulation: "turn", handle: "rim", keys },
          ...bodied(body, `mark${marks.length}Clear`),
          ...mannered(manner),
        },
      },
    };
  }

  function sawn({ saw, hand, cut, angle, stroke, depth, strokes, steady, stance, body, pace, manner }: ISavedSaw): IResolved {
    const slope: number = angle * Math.PI / 180;
    const seconds: number = pace.saw / (2 * strokes);
    return {
      instants: { sawed: "sawingLeft" },
      action: {
        name: "workSurface",
        params: {
          hand, by: { type: "tool", prop: saw, site: "face" }, withdraw: pace.withdraw,
          passes: [{
            name: "sawing", approach: pace.approach,
            // The line of the blade is +Z of the surface, down its slope ahead.
            on: { type: "proportional", of: cut, yaw: 90, pitch: angle },
            path: {
              type: "strokes", from: { z: stroke.back }, to: { z: stroke.out }, count: strokes, seconds: { out: seconds, back: seconds },
              // The blade sinks straight down through the wood.
              step: { y: -depth * Math.cos(slope) / strokes, z: depth * Math.sin(slope) / strokes },
            },
            attitude: { forward: { x: 1, y: 0, z: 0 }, up: { x: 0, y: -1, z: 0 } },
          }],
          other: { type: "laid", surface: "palm", places: [{ on: steady, from: "sawing", until: "sawingLeft" }] },
          ...(stance === undefined ? {} : {
            steps: {
              lift: stance.lift,
              falls: [
                { foot: stance.foot, ahead: -stance.back, leave: "start", land: "sawing" },
                { foot: stance.foot, ahead: 0, leave: "sawingLeft", land: "end" },
              ],
            },
          }),
          ...bodied(body, "sawingLeft"),
          ...mannered(manner),
        },
      },
    };
  }

  function sanded({ block, hand, on, from, to, strokes, steady, sweep, body, pace, manner }: ISavedSand): IResolved {
    const seconds: number = pace.sand / (2 * strokes);
    const places: readonly Craft.ILaid["places"][number][] = [
      ...(steady === undefined ? [] : [{ on: steady, from: "sanding", until: "sandingLeft" }]),
      ...(sweep === undefined ? [] : [{ on: sweep.from, from: "sweeping" }, { on: sweep.to, from: "swept" }]),
    ];
    return {
      action: {
        name: "workSurface",
        params: {
          hand, by: { type: "tool", prop: block, site: "gritFace" },
          withdraw: sweep === undefined ? pace.withdraw : pace.turn,
          passes: [{
            name: "sanding", on, approach: pace.approach,
            path: { type: "strokes", from, to, count: strokes, seconds: { out: seconds, back: seconds } },
            attitude: { forward: { x: 0, y: 0, z: 1 }, up: { x: 0, y: -1, z: 0 } },
          }],
          ...(sweep === undefined ? {} : {
            moments: [{ name: "sweeping", seconds: pace.sweep }, { name: "swept", seconds: pace.withdraw }],
          }),
          ...(places.length === 0 ? {} : { other: { type: "laid", surface: "palm", places } }),
          ...bodied(body, "sandingLeft"),
          ...mannered(manner),
        },
      },
    };
  }

  function carded(saved: ISavedCardWork): IResolved {
    switch (saved.type) {
      case "riffle": {
        const { type: _type, thumb: _thumb, ...present } = saved;
        // The right hand always cut the deck, and bent thumbs held the inner near corners up.
        return {
          action: {
            name: "riffleShuffle",
            params: { ...present, draws: "right", corners: { upper: cornerOf(saved.deck, "rightHalf"), lower: cornerOf(saved.deck, "leftHalf") } },
          },
        };
      }
      case "overhand": {
        const { type: _type, ...present } = saved;
        return { action: { name: "overhandShuffle", params: present } };
      }
      case "squareDeck": {
        const { type: _type, apart, ...present } = saved;
        // Each hand held its own half, one as far beyond the middle as the other lay short of it.
        const holds: Play.ISquareDeck["holds"] = {
          left: { site: "leftHalf", along: apart }, right: { site: "rightHalf", along: -apart },
        };
        return { action: { name: "squareDeck", params: { ...present, holds } } };
      }
      case "fan": {
        const { type: _type, ...present } = saved;
        return { action: { name: "fanCards", params: present } };
      }
    }
  }

  function filmed(saved: ISavedGear): IResolved {
    switch (saved.type) {
      case "clapperboard": {
        const { type: _type, ...present } = saved;
        // The head always followed the stick.
        const stick: IAutoMovieMotionFrameTarget = { type: "site", entity: saved.slate, site: "stickGrip" };
        return { action: { name: "clapSlate", params: { ...present, body: { gaze: { target: stick, recruit: "head" } } } } };
      }
      case "boomMic": {
        const { type: _type, ...present } = saved;
        return { action: { name: "boomTalk", params: present } };
      }
      case "tripodCamera": {
        const { type: _type, ...present } = saved;
        return { action: { name: "operateCamera", params: present } };
      }
    }
  }

  const { cardWidth, cardLength } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.cardDeck;

  /** Metres a bent thumb held the corner off the table, and in from the near edge. */
  const THUMB = { lift: 0.01, inset: 0.01 } as const;

  function cornerOf(deck: string, half: "leftHalf" | "rightHalf"): Play.ICorner {
    const inner: 1 | -1 = half === "rightHalf" ? 1 : -1;
    const at = (metres: number): IAutoMovieMotionFrameTarget => ({
      type: "proportional", of: { type: "site", entity: deck, site: half },
      x: { metres: inner * cardWidth / 2 }, y: { metres }, z: { metres: THUMB.inset - cardLength / 2 },
      facing: { y: { x: inner, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } },
    });
    return { up: at(THUMB.lift), down: at(0) };
  }

  /** The rest of the body over the work, whose eyes are a look of their own now. */
  function bodied(body: Craft.IThrowClay["body"], last: string): Pick<Craft.IWorkSurface, "body" | "looks"> {
    if (body === undefined) return {};
    const { gaze, ...rest } = body;
    return {
      body: rest,
      ...(gaze === undefined ? {} : { looks: [{ target: gaze.target, from: "start", until: last }] }),
    };
  }

  function mannered(manner: IAutoMovieMotionManner | undefined): { manner?: IAutoMovieMotionManner } {
    return manner === undefined ? {} : { manner };
  }

  function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "left" ? "right" : "left";
  }
}
