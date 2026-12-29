import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { builtCount } from "../authored-measures/builtCount";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** The axle, of the core's diameter, and the roller's pin, of the roller's; estimates. */
const PINS = { axle: 0.16, roller: 0.25 } as const;

/** Lies along the axles, its own `+X` down and `+Z` to the front. */
const ACROSS: IObjectPart.Turn = OBJECT_TURNS.Y_TO_POS_X_ROLL;

/**
 * A tape dispenser on its pistol handle. The tape runs from its roll under the rubber roller
 * and up to the cutter in front of it.
 */
export function declareTapeDispenserPart(
  params: AutoMovieArchetypePackingTools.ITapeDispenserPartParams,
  reference: (typeof AutoMovieArchetypePackingTools.REFERENCE)["packingTapeDispenser"],
  build: AutoMovieArchetypePackingTools.ITapeDispenserBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.teeth,
    params.axleDiameter,
    params.pinDiameter,
    params.handle,
  ]);
  const { handleLength, handleWidth, handleDepth, frameThickness, rollWidth } = size;
  const { leadLength, tapeThickness, cutterDepth, cutterThickness } = size;
  // The gear and the law of the winding take numbers.
  const rollDiameter: number = params.rollDiameter ?? reference.rollDiameter;
  const coreDiameter: number = params.coreDiameter ?? reference.coreDiameter;
  const rollerDiameter: number = params.rollerDiameter ?? reference.rollerDiameter;
  const stated = params.teeth ?? 12;
  const teeth = builtCount(stated, 1);
  const roll: number = 0.5 * rollDiameter;
  const core: number = 0.5 * coreDiameter;
  const boreShare = core / roll;
  const coreArea = boreShare * boreShare;
  const travel = 1 - boreShare;
  const roller: number = 0.5 * rollerDiameter;
  const axle: Measure = scaled<string>(0.5, params.axleDiameter ?? PINS.axle * coreDiameter);
  const pin: Measure = scaled<string>(0.5, params.pinDiameter ?? PINS.roller * rollerDiameter);
  const clear: Measure = scaled<string>(build.clear, frameThickness);
  const saddle: Measure = scaled<string>(build.saddle, frameThickness);
  const saddleTop: Measure = sum<string>(handleLength, saddle);
  const hub: IObjectPart.Point = [0, sum<string>(sum<string>(saddleTop, clear), roll), 0];
  const low: Measure = difference<string>(hub[1], size.rollerDrop);
  const wheel: IObjectPart.Point = [0, low, sum<string>(roll + roller, tapeThickness)];
  const front: Measure = sum<string>(wheel[2], sum<string>(roller, tapeThickness));
  const top: Measure = sum<string>(low, leadLength);
  const edge: Measure = scaled<string>(0.5, rollWidth);
  const inner: Measure = sum<string>(edge, clear);
  const outer: Measure = sum<string>(inner, frameThickness);
  const barDepth: Measure = scaled<string>(build.bar, cutterDepth);
  const back: Measure = difference<string>(front, cutterDepth);
  const steel = { matter: "steel" } as const;
  const plastic = { matter: "plastic" } as const;
  const tape = { matter: "plastic", drawn: true } as const;
  /** A pin from the plate to the far edge of the tape. */
  const across = (radius: Measure, [, y, z]: IObjectPart.Point): IObjectPart.IPiece =>
    rodPiece(radius, sum<string>(inner, edge), {
      ...steel,
      at: [scaled<string>(-0.5, clear), y, z],
      turn: ACROSS,
    });
  const handle = fitHandle(
    params.handle,
    { at: [0, handleLength, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: {
        handle: boxPiece([handleWidth, handleLength, handleDepth], {
          ...plastic,
          at: [0, scaled<string>(0.5, handleLength), 0],
          slab: {
            along: "y",
            corner: scaled<string>(0.45, handleWidth),
            round: scaled<string>(0.05, handleWidth),
          },
        }),
      },
      sites: {
        grip: bodyGrip(
          [0, scaled<string>(0.5, handleLength), 0],
          "y-z",
          handleLength,
          scaled<string>(0.5, handleDepth),
          plastic,
        ),
      },
    },
  );
  const saddleWidth: Measure = sum<string>(outer, scaled<string>(0.5, handleWidth));
  const lead: IObjectPart.Point = [
    0,
    sum<string>(low, scaled<string>(0.5, leadLength)),
    difference<string>(front, scaled<string>(0.5, tapeThickness)),
  ];
  return declareObjectPart({
    counts: { teeth: { count: stated, least: 1, reason: "A cutter needs a tooth." } },
    kg,
    pieces: {
      saddle: boxPiece([saddleWidth, saddle, handleDepth], {
        ...plastic,
        at: [
          scaled<string>(0.5, difference<string>(scaled<string>(0.5, handleWidth), outer)),
          sum<string>(handleLength, scaled<string>(0.5, saddle)),
          0,
        ],
      }),
      ...plateOf({
        x: scaled<string>(-1, sum<string>(inner, scaled<string>(0.5, frameThickness))),
        thickness: frameThickness,
        half: scaled<string>(0.5, handleDepth),
        saddleTop,
        hub: sum<string>(hub[1], scaled<string>(build.shoulder.height, axle)),
        low: difference<string>(low, build.gusset * roller),
        front: sum<string>(wheel[2], build.nose * roller),
        top: sum<string>(top, frameThickness),
      }),
      axle: across(axle, hub),
      pin: across(pin, wheel),
      roll: {
        ...rodPiece(roll, rollWidth, { ...plastic, bore: core }),
        on: "tapeRoll",
        at: hub,
        turn: ACROSS,
        // Only the outside moves. At full discharge both walls meet on the hub.
        form: {
          control: "winding",
          rows: [
            { at: 0 },
            { at: travel, shape: rodPiece(core, rollWidth, { ...plastic, bore: core }).shape },
          ],
        },
      },
      hub: rodPiece(core, rollWidth, {
        ...plastic,
        kgPerM3: HUB,
        bore: axle,
        on: "tapeRoll",
        at: hub,
        turn: ACROSS,
      }),
      roller: rodPiece(roller, rollWidth, {
        matter: "rubber",
        bore: pin,
        on: "roller",
        at: wheel,
        turn: ACROSS,
      }),
      cutterBar: boxPiece(
        [sum<string>(outer, edge), difference<string>(frameThickness, cutterThickness), barDepth],
        {
          ...plastic,
          at: [
            scaled<string>(0.5, difference<string>(edge, outer)),
            sum<string>(top, scaled<string>(0.5, sum<string>(frameThickness, cutterThickness))),
            sum<string>(back, scaled<string>(0.5, barDepth)),
          ],
        },
      ),
      ...(teeth === 0 ? {} : { cutter: {
        ...steel,
        shape: {
          type: "extrusion" as const,
          depth: cutterThickness,
          outer: [
            { x: scaled<string>(-1, edge), y: 0 },
            { x: edge, y: 0 },
            ...Array.from({ length: 2 * teeth + 1 }, (_, i) => ({
              x: scaled<string>(1 - i / teeth, edge),
              y: i % 2 === 1 ? cutterDepth : scaled<string>(1 - build.tooth, cutterDepth),
            })),
          ],
        },
        at: [0, sum<string>(top, scaled<string>(0.5, cutterThickness)), back] as const,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      } }),
      run: runOf(size, roll, core, travel, low, hub[1]),
      wrap: turnedPiece(
        [
          { y: scaled<string>(-1, edge), radius: sum<string>(roller, tapeThickness), bore: roller },
          { y: edge, radius: sum<string>(roller, tapeThickness), bore: roller },
        ],
        { ...tape, at: wheel, turn: ACROSS, arc: { from: -90, to: 90 } },
      ),
      lead: boxPiece([rollWidth, leadLength, tapeThickness], { ...tape, at: lead }),
      ...handle.pieces,
    },
    components: handle.components,
    moves: {
      roller: { type: "hinge", range: "endless", at: wheel, turn: ACROSS },
      tapeRoll: {
        type: "hinge",
        range: "endless",
        at: hub,
        turn: ACROSS,
        drive: "follower",
      },
    },
    sites: {
      ...(teeth === 0 ? {} : { cutterEdge: {
        at: [0, sum<string>(top, scaled<string>(0.5, cutterThickness)), front],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: rollWidth, depth: cutterThickness },
        matter: "steel",
      } }),
      tapeLead: {
        at: [0, lead[1], front],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: rollWidth, depth: leadLength },
        matter: "plastic",
      },
      ...handle.sites,
    },
    rig: {
      channels: [
        { id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
        // How much of its radius the roll has lost, which the tape's area decides.
        { id: "thinned", unit: "share", range: { least: 0, most: travel }, rest: 0 },
      ],
      couplings: [
        ...["leaving", "winding"].map((of) => ({
          type: "table" as const,
          id: `${of}Gear`,
          leader: { of: "thinned" },
          follower: { of },
          rows: [{ leader: 0, follower: 0 }, { leader: travel, follower: travel }],
        })),
        {
          type: "sum",
          id: "tapeGear",
          // The tape passes both at one speed and turns them opposite ways.
          terms: [
            { coordinate: { of: "tapeRoll" }, factor: 1 },
            { coordinate: { of: "roller" }, factor: rollerDiameter / rollDiameter },
          ],
          range: { least: 0, most: 0 },
        },
        {
          type: "formula",
          id: "thinning",
          leader: { of: "unwound" },
          follower: { of: "thinned" },
          value: {
            type: "-",
            left: 1,
            right: {
              type: "sqrt",
              of: {
                type: "+",
                left: coreArea,
                right: {
                  type: "*",
                  left: { type: "-", left: 1, right: "leader" },
                  right: 1 - coreArea,
                },
              },
            },
          },
        },
      ],
    },
  });
}

/** Density of a ribbed plastic hub taken as a whole, kilograms per cubic metre; an estimate. */
const HUB: number = 320;

/** The side plate: a post from the saddle up to the hub and an arm out to the roller's pin. */
function plateOf(plate: {
  readonly x: Measure;
  readonly thickness: Measure;

  /** Half the post's depth. */
  readonly half: Measure;
  readonly saddleTop: Measure;

  /** The post's top, over the hub. */
  readonly hub: Measure;

  /** The arm's lower and upper edge and its front end. */
  readonly low: Measure;
  readonly top: Measure;
  readonly front: Measure;
}): Record<"post" | "arm", IObjectPart.IPiece> {
  const { x, thickness, half, saddleTop, hub, low, top, front } = plate;
  const middle = (from: Measure, to: Measure): Measure =>
    scaled<string>(0.5, sum<string>(from, to));
  return {
    post: boxPiece([thickness, difference<string>(hub, saddleTop), scaled<string>(2, half)], {
      matter: "plastic",
      at: [x, middle(saddleTop, hub), 0],
    }),
    arm: boxPiece([thickness, difference<string>(top, low), difference<string>(front, half)], {
      matter: "plastic",
      at: [x, middle(low, top), middle(half, front)],
    }),
  };
}

/** The roller end stays put while the upper edge follows the shrinking winding. */
function runOf(
  { rollWidth, tapeThickness }: Readonly<Record<"rollWidth" | "tapeThickness", Measure>>,
  roll: number,
  core: number,
  travel: number,
  low: Measure,
  high: Measure,
): IObjectPart.IPiece {
  const strip = (radius: number): IObjectPart.IPiece["shape"] => ({
    type: "extrusion",
    depth: rollWidth,
    outer: [
      { x: roll, y: low },
      { x: sum<string>(roll, tapeThickness), y: low },
      { x: sum<string>(radius, tapeThickness), y: high },
      { x: radius, y: high },
    ],
  });
  return {
    matter: "plastic",
    drawn: true,
    turn: OBJECT_TURNS.X_TO_POS_Z,
    shape: strip(roll),
    form: {
      control: "leaving",
      rows: [{ at: 0 }, { at: travel, shape: strip(core) }],
    },
  };
}
