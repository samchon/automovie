import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRetailCheckout as RetailCheckout } from "../../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { quotient } from "../../authored-measures/quotient";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { beamSolid } from "../mechanism/beamSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { leaning } from "../mechanism/leaning";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";
import { wireArc } from "../mechanism/wireArc";

type Dimension = Exclude<RetailCheckout.Dimension, "mass" | "headBackWidth" | "headChamfer">;
type Size = Readonly<Record<Dimension, PartMeasure>>;
type Members = Readonly<Record<string, IPartMember>> & Readonly<{ body: IPartMember }>;

/** Declare a handheld barcode scanner, or a checkout counter with a running belt. */
export function declareRetailCheckoutPart(
  params: RetailCheckout.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "checkoutCounter", slats = 11, mass, drawings, ...stated } = params;
  const { mass: usual, ...reference } = RetailCheckout.REFERENCE[kind];
  const size: Size = sized<Dimension>(reference, stated);
  return declareMechanismPart({
    members: kind === "barcodeScanner" ? scanner(size) : counter(size, slats),
    totalKg: mass ?? usual,
    drawings,
  });
}

/** A head on a leaning pistol grip, whose trigger is pressed back toward the grip. */
function scanner(size: Size): Members {
  const { headWidth, headHeight, headDepth, handleLean, footHeight, windowWidth, windowHeight } =
    size;
  const neck: PartMeasure = plus(footHeight, size.handleLength);
  const lean: PartMeasure = times(-1, handleLean);
  const front: PartMeasure = times(0.5, headDepth);
  const glass: PartMeasure = plus(front, size.windowThickness);
  const middle: PartMeasure = plus(neck, times(0.5, headHeight));
  const foot: PartMeasure = times(0.5, size.footDiameter);
  const { triggerDepth, triggerHeight } = size;
  const slope: PartMeasure = {
    function: "atan",
    of: quotient(handleLean, size.handleLength),
  };
  // The lever hangs from the top front edge of the leaning handle.
  const edge = leaning(times(0.5, size.handleDepth), slope);
  const root: PartPoint = [0, minus(neck, edge.aside), edge.up];
  // The finger lies in the bottom of the hollow between its two horns.
  const finger: PartPoint = [
    0,
    minus(root[1], times(0.5, triggerHeight)),
    plus(root[2], times(0.5, triggerDepth)),
  ];
  return {
    body: {
      solids: {
        foot: tubeSolid("abs", [foot, 0], footHeight, [0, 0, lean], heft(0.02)),
        handle: beamSolid(
          "abs",
          [size.handleWidth, size.handleDepth],
          [0, footHeight, lean],
          [0, neck, 0],
          heft(0.06),
        ),
        head: boxSolid("abs", [headWidth, headHeight, headDepth], [0, middle, 0], heft(0.075)),
        window: blockSolid(
          "glass",
          [times(-0.5, windowWidth), minus(middle, times(0.5, windowHeight)), front],
          [times(0.5, windowWidth), plus(middle, times(0.5, windowHeight)), glass],
          heft(0.004),
        ),
      },
      sites: {
        grip: ledgeContact(
          size.handleLength,
          size.handleDepth,
          [0, plus(footHeight, times(0.5, size.handleLength)), times(0.5, lean)],
          turning("x", slope, facing("-z", "+y")),
        ),
        scanWindow: padContact([windowWidth, windowHeight], [0, middle, glass], facing("+z")),
        mount: roundContact(foot, [0, 0, lean], facing("-y")),
      },
    },
    trigger: {
      joint: {
        type: "slide",
        at: finger,
        turn: facing("-z"),
        range: [0, size.triggerTravel],
      },
      solids: {
        lever: {
          material: "abs",
          at: root,
          turn: facing("+y", "+z"),
          shape: {
            type: "extrusion",
            outer: [
              { x: 0, y: 0 },
              { x: triggerDepth, y: 0 },
              { x: times(0.5, triggerDepth), y: times(-0.5, triggerHeight) },
              { x: triggerDepth, y: times(-1, triggerHeight) },
              { x: 0, y: times(-1, triggerHeight) },
            ],
            depth: size.triggerWidth,
          },
          ...heft(0.003),
        },
      },
      sites: {
        triggerPush: padContact([size.triggerWidth, triggerHeight], finger, facing("+z")),
      },
    },
  };
}

/**
 * A body on a recessed plinth, with the belt, the scanner glass and the packing area along its top.
 *
 * `run` carries the places `slat0` and on along the upper side of the belt toward `+X`.
 */
function counter(size: Size, slats: number): Members {
  const { length, depth, height, toeKick, toeRecess, beltLength, beltWidth, ledgeDepth } = size;
  const x: PartMeasure = times(0.5, length);
  const z: PartMeasure = times(0.5, depth);
  const plate: PartMeasure = minus(height, size.inlayProud);
  const under: PartMeasure = minus(plate, size.topThickness);
  // From the bagging end: the packing area, the scanner glass, then the belt.
  const glass: PartMeasure = minus(x, size.packingLength);
  const head: PartMeasure = minus(glass, size.scannerLength);
  const tail: PartMeasure = minus(head, beltLength);
  const wire: PartMeasure = times(0.5, size.wireDiameter);
  const hook: PartMeasure = minus(under, size.baggingRadius, wire);
  const straight: PartMeasure = minus(size.baggingReach, size.baggingRadius);
  const places: Record<string, IPartContact> = {};
  for (let index = 0; index < slats; ++index)
    places[`slat${index}`] = padContact(
      [times(1 / slats, beltLength), beltWidth],
      [plus(tail, times((index + 0.5) / slats, beltLength)), height, 0],
      facing("+y"),
    );
  return {
    body: {
      solids: {
        plinth: blockSolid(
          "pine",
          [minus(toeRecess, x), 0, minus(toeRecess, z)],
          [minus(x, toeRecess), toeKick, minus(z, toeRecess)],
          heft(8),
        ),
        body: blockSolid("pine", [times(-1, x), toeKick, times(-1, z)], [x, under, z], heft(50)),
        top: blockSolid("pine", [times(-1, x), under, times(-1, z)], [x, plate, z], heft(18)),
        belt: blockSolid(
          "rubber",
          [tail, minus(height, size.beltThickness), times(-0.5, beltWidth)],
          [head, height, times(0.5, beltWidth)],
          heft(4),
        ),
        scannerBed: blockSolid(
          "glass",
          [head, plate, times(-0.5, size.scannerWidth)],
          [glass, height, times(0.5, size.scannerWidth)],
          heft(1),
        ),
        ledge: blockSolid(
          "pine",
          [times(-1, x), minus(under, size.ledgeThickness), z],
          [x, under, plus(z, ledgeDepth)],
          heft(4),
        ),
        hook: tubeSolid("steel", [wire, 0], straight, [x, hook, 0], {
          turn: facing("+x"),
          ...heft(0.1),
        }),
        hookCurl: wireArc(
          "steel",
          size.baggingRadius,
          wire,
          [plus(x, straight), plus(hook, size.baggingRadius), 0],
          facing("+z", "+x"),
          { from: 0, to: 90 },
          heft(0.06),
        ),
      },
      sites: {
        belt: padContact(
          [beltLength, beltWidth],
          [times(0.5, plus(tail, head)), height, 0],
          facing("+y"),
        ),
        scannerTop: padContact(
          [size.scannerLength, size.scannerWidth],
          [times(0.5, plus(head, glass)), height, 0],
          facing("+y"),
        ),
        baggingHook: edgeContact(
          straight,
          [plus(x, times(0.5, straight)), plus(hook, wire), 0],
          facing("+y"),
        ),
        customerEdge: padContact(
          [length, ledgeDepth],
          [0, under, plus(z, times(0.5, ledgeDepth))],
          facing("+y"),
        ),
      },
    },
    run: {
      joint: {
        type: "slide",
        at: [tail, height, 0],
        turn: facing("+x"),
        range: [0, beltLength],
      },
      sites: places,
    },
  };
}
