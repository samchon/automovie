import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../../../templates/props/AutoMovieArchetypeBeverageSingleUse";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BEVERAGE_SINGLE_USE_BUILD } from "../beverage-single-use/BEVERAGE_SINGLE_USE_BUILD";
import { BEVERAGE_SINGLE_USE_REFERENCE } from "../beverage-single-use/BEVERAGE_SINGLE_USE_REFERENCE";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedPiece } from "../object-parts/turnedPiece";
import { vesselPiece } from "../object-parts/vesselPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

type Measure = IObjectPart.Measure;

/** Wall of a straw over its diameter where its author states none: 0.45 mm of 6 mm (estimate). */
const STRAW_WALL_SHARE: number = 0.075;

/** A takeaway cup, its lid alone or a drink can. */
export function declareBeverageSingleUsePart(
  params: AutoMovieArchetypeBeverageSingleUse.IPartParams = {},
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "takeawayCup":
      return cupPart(params);
    case "takeawayLid":
      return lidPart(params);
    case "beverageCan":
    case undefined:
      return canPart(params);
  }
}

function cupPart(
  params: AutoMovieArchetypeBeverageSingleUse.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(BEVERAGE_SINGLE_USE_REFERENCE.takeawayCup, params, [
    // The reference mass is that of the cup with its own lid.
    params.lid === true ? undefined : params.lid,
    params.straw,
  ]);
  const foot: Measure = scaled<string>(0.5, size.baseDiameter);
  const lower: Measure = scaled<string>(0.5, size.lowerDiameter);
  const rim: Measure = scaled<string>(0.5, size.rimDiameter);
  const sleeveTop = sum<string>(size.sleeveBase, size.sleeveHeight);
  const upper: Measure = scaled<string>(0.5, size.upperDiameter);
  const wall: Measure = size.wallThickness;
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: foot },
      { y: size.sleeveBase, radius: lower },
      { y: sleeveTop, radius: upper },
      { y: size.height, radius: rim },
    ],
    held: 1,
    wall,
    floor: wall,
    matter: "paper",
  });
  const sleeveAt = (y: Measure, bore: Measure) => ({
    y,
    radius: sum<string>(bore, size.sleeveThickness),
    bore,
  });
  const middle: Measure = sum<string>(
    size.sleeveBase,
    scaled<string>(0.5, size.sleeveHeight),
  );
  const supplied = typeof params.lid === "object" ? params.lid : undefined;
  const straw = params.straw;
  const lid =
    params.lid === false || supplied !== undefined
      ? undefined
      : lidOf(size, size.height, straw?.diameter);
  return declareObjectPart({
    kg,
    pieces: {
      body: vessel.pieces.body,
      sleeve: turnedPiece(
        [
          sleeveAt(size.sleeveBase, lower),
          sleeveAt(sleeveTop, upper),
        ],
        { matter: "paper", drawing: ROUND_DRESSES.easedRing },
      ),
      ...lid?.pieces,
      ...(straw !== undefined
        ? {
            straw: rodPiece(scaled<string>(0.5, straw.diameter), straw.length, {
              bore: difference<string>(
                scaled<string>(0.5, straw.diameter),
                straw.wall ?? scaled<string>(STRAW_WALL_SHARE, straw.diameter),
              ),
              matter: "plastic",
              at: [0, sum<string>(wall, scaled<string>(0.5, straw.length)), 0],
            }),
          }
        : {}),
    },
    components:
      supplied !== undefined
        ? {
            lid: {
              part: supplied,
              at: [0, size.height, 0],
              sites: { lip: "lip", lidEdge: "lidEdge" },
            },
          }
        : {},
    sites: {
      ...vessel.sites,
      ...(params.lid === false
        ? {
            lip: rimLip(size.height, difference<string>(rim, scaled<string>(0.5, wall)), wall, "paper"),
          }
        : {}),
      ...(lid?.sites ?? {}),
      body: bodyGrip(
        [0, middle, 0],
        "y+z",
        size.sleeveHeight,
        sum<string>(scaled<string>(0.5, sum<string>(lower, upper)), size.sleeveThickness),
        { matter: "paper" },
      ),
      ...(straw !== undefined
        ? {
            strawTip: {
              at: [0, sum<string>(wall, straw.length), 0],
              surface: { type: "round", radius: scaled<string>(0.5, straw.diameter) },
              matter: "plastic",
            },
          }
        : {}),
    },
  });
}

function lidPart(
  params: AutoMovieArchetypeBeverageSingleUse.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(BEVERAGE_SINGLE_USE_REFERENCE.takeawayLid, params);
  const lid = lidOf(size, 0);
  return declareObjectPart({
    kg,
    pieces: lid.pieces,
    sites: {
      ...lid.sites,
      body: bodyGrip(
        [0, scaled<string>(difference<never>(0.5, BEVERAGE_SINGLE_USE_BUILD.lid.skirt), size.lidHeight), 0],
        "y+z",
        size.lidHeight,
        scaled<string>(0.5, size.rimDiameter),
        { matter: "plastic" },
      ),
    },
  });
}

/** A lid whose seat lies at `seat`: a plate, a skirt that reaches below the seat, and a spout. */
function lidOf(
  size: Readonly<
    Record<"rimDiameter" | "wallThickness" | "lidHeight" | "sipDiameter", Measure>
  >,
  seat: Measure,
  strawDiameter?: Measure,
): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly sites: Record<string, IObjectPart.ISite>;
} {
  const build = BEVERAGE_SINGLE_USE_BUILD.lid;
  const wall: Measure = size.wallThickness;
  const radius: Measure = scaled<string>(0.5, size.rimDiameter);
  const bore: Measure = difference<string>(radius, wall);
  const top: Measure = sum<string>(seat, scaled<string>(difference<never>(1, build.skirt), size.lidHeight));
  const spout: Measure = scaled<string>(build.spout, size.lidHeight);
  const out: Measure = difference<string>(
    radius,
    scaled<string>(build.spoutInset, size.sipDiameter),
  );
  const strawBore: Measure | undefined =
    strawDiameter === undefined
      ? undefined
      : scaled<string>(0.5, scaled<string>(build.strawHole, strawDiameter));
  return {
    pieces: {
      lidPlate: rodPiece(radius, wall, {
        ...(strawBore === undefined ? {} : { bore: strawBore }),
        matter: "plastic",
        at: [0, difference<string>(top, scaled<string>(0.5, wall)), 0],
        drawing: FIXTURE_DRESSES.disc,
      }),
      lidSkirt: turnedPiece(
        [
          { y: difference<string>(seat, scaled<string>(build.skirt, size.lidHeight)), radius, bore },
          { y: difference<string>(top, wall), radius, bore },
        ],
        { matter: "plastic", drawing: ROUND_DRESSES.easedRing },
      ),
      lidSpout: turnedPiece(
        [
          { y: 0, radius: scaled<string>(build.spoutRoot, size.sipDiameter) },
          { y: spout, radius: scaled<string>(build.spoutTop, size.sipDiameter) },
        ],
        { matter: "plastic", at: [0, top, out], drawing: ROUND_DRESSES.easedRing },
      ),
    },
    sites: {
      lidEdge: {
        at: [0, top, 0],
        surface: {
          type: "round",
          radius: difference<string>(radius, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter: "plastic",
      },
      lip: {
        at: [0, sum<string>(top, spout), out],
        surface: { type: "round", radius: scaled<string>(0.5, size.sipDiameter) },
        matter: "plastic",
      },
    },
  };
}

function canPart(
  params: AutoMovieArchetypeBeverageSingleUse.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(BEVERAGE_SINGLE_USE_REFERENCE.beverageCan, params);
  const { mouth, rivet, sheet, finger, lift, fold } = BEVERAGE_SINGLE_USE_BUILD.can;
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const neck: Measure = scaled<string>(0.5, size.neckDiameter);
  const wall: Measure = size.wallThickness;
  const inner: Measure = difference<string>(neck, wall);
  const plate: Measure = difference<string>(size.height, size.recessDepth);
  const thin: Measure = scaled<string>(sheet, wall);
  const post: Measure = scaled<string>(rivet.height, size.tabThickness);
  const tabFoot: Measure = sum<string>(plate, post);
  const tabMiddle: Measure = sum<string>(tabFoot, scaled<string>(0.5, size.tabThickness));
  return declareObjectPart({
    kg,
    pieces: {
      body: vesselPiece(
        [
          { y: 0, radius: neck },
          { y: size.shoulderHeight, radius },
          { y: difference<string>(size.height, size.shoulderHeight), radius },
          { y: size.height, radius: neck },
        ],
        wall,
        wall,
        { matter: "aluminium" },
      ),
      plate: rodPiece(inner, thin, {
        matter: "aluminium",
        at: [0, difference<string>(plate, scaled<string>(0.5, thin)), 0],
        drawing: FIXTURE_DRESSES.disc,
      }),
      rivet: rodPiece(scaled<string>(rivet.radius, size.tabWidth), post, {
        matter: "aluminium",
        at: [0, sum<string>(plate, scaled<string>(0.5, post)), 0],
        drawing: PROP_DRESSES.button,
      }),
      tab: {
        ...boxPiece([size.tabWidth, size.tabThickness, size.tabLength], {
          matter: "aluminium",
          on: "pullTab",
          at: [0, tabMiddle, scaled<string>(-0.5, size.tabLength)],
        }),
        drawing: JOINERY_DRESSES.board,
      },
      // The plate is whole in the solid, and the flap shows on it where it opens.
      flap: boxPiece(
        [scaled<string>(scaled<never>(2, mouth.across), inner), thin, scaled<string>(scaled<never>(2, mouth.along), inner)],
        {
          matter: "aluminium",
          drawn: true,
          on: "mouthFlap",
          at: [0, plate, scaled<string>(mouth.centre, inner)],
        },
      ),
    },
    moves: {
      pullTab: {
        type: "hinge",
        at: [0, tabFoot, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [0, lift],
      },
      // It stays down when the tab comes back, so it is no follower of the tab.
      mouthFlap: {
        type: "hinge",
        at: [0, plate, scaled<string>(difference<never>(mouth.centre, mouth.along), inner)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: [0, fold],
      },
    },
    sites: {
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: neck },
        matter: "aluminium",
      },
      body: bodyGrip(
        [0, scaled<string>(0.5, size.height), 0],
        "y+z",
        difference<string>(size.height, scaled<string>(2, size.shoulderHeight)),
        radius,
        { matter: "aluminium" },
      ),
      mouth: {
        at: [0, plate, scaled<string>(mouth.centre, inner)],
        surface: { type: "round", radius: scaled<string>(mouth.along, inner) },
      },
      lip: rimLip(size.height, difference<string>(neck, scaled<string>(0.5, wall)), wall, "aluminium"),
      lidEdge: {
        at: [0, size.height, 0],
        surface: {
          type: "round",
          radius: difference<string>(neck, scaled<string>(0.5, wall)),
          thickness: wall,
        },
        matter: "aluminium",
      },
      tabEdge: {
        on: "pullTab",
        at: [0, tabMiddle, scaled<string>(-1, size.tabLength)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: size.tabWidth, depth: size.tabThickness },
        // How far a fingertip reaches under the tab.
        height: scaled<string>(finger, size.tabLength),
        matter: "aluminium",
      },
    },
  });
}

/** The front of a round rim, which a mouth meets. */
function rimLip(
  y: Measure,
  radius: Measure,
  wall: Measure,
  matter: IObjectPart.Matter,
): IObjectPart.ISite {
  return {
    at: [0, y, radius],
    surface: { type: "span", length: radius, radius: scaled<string>(0.5, wall) },
    matter,
  };
}
