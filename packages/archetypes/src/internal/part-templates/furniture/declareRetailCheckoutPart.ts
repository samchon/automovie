import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRetailCheckout } from "../../../models/furniture/AutoMovieArchetypeRetailCheckout";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import { countLimit } from "../../authored-measures/countLimit";
import { RETAIL_CHECKOUT_FIT } from "../../retail-checkout/RETAIL_CHECKOUT_FIT";
import { PART_FRAMES } from "../PART_FRAMES";
import type { IPartMechanism } from "../mechanism/IPartMechanism";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { beamSolid } from "../mechanism/beamSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wireArc } from "../mechanism/wireArc";
import { repeatedRow } from "../repeatedRow";

type Dimension = Exclude<AutoMovieArchetypeRetailCheckout.Dimension, "mass" | "headBackWidth" | "headChamfer">;
type Size = Readonly<Record<Dimension, PartMeasure>>;
type Layout = Pick<IPartMechanism, "members" | "fixtures" | "couplings">;

/** Pitch and raised height of the belt's moulded grip ribs, metres (estimated). */
const BELT_RIB = { pitch: 0.1, height: 0.001 } as const;

/** Declare a handheld barcode scanner, or a checkout counter with a running belt. */
export function declareRetailCheckoutPart(
  params: AutoMovieArchetypeRetailCheckout.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "checkoutCounter", slats, mass, drawings, ...stated } = params;
  if (kind === "barcodeScanner") {
    // The part uses a rectangular head. Only the profiled model has a back width and chamfers.
    const { headBackWidth: _back, headChamfer: _chamfer, ...reference } =
      AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;
    const { headBackWidth: _backLimit, headChamfer: _chamferLimit, ...limits } =
      RETAIL_CHECKOUT_FIT.barcodeScanner.limits;
    return declareDrawnPart<AutoMovieArchetypeRetailCheckout.Dimension | "halfDepth" | "slope" | "fall" | "offset">(
      {
        family: "barcodeScanner",
        units: { ...AutoMovieArchetypeRetailCheckout.UNITS, halfDepth: "m", slope: "degrees", fall: "m", offset: "m" },
        limits,
        constraints: RETAIL_CHECKOUT_FIT.rectangularHead,
        laws: {
          halfDepth: { operator: "*", left: 0.5, right: { dimension: "handleDepth" } },
          slope: { type: "inclination", rise: "handleLean", run: "handleLength" },
          fall: { type: "projection", length: "halfDepth", angle: "slope", axis: "across" },
          offset: { type: "projection", length: "halfDepth", angle: "slope", axis: "along" },
        },
      },
      sized<AutoMovieArchetypeRetailCheckout.Dimension>(reference, { ...stated, mass }),
      (size) => declareMechanismPart({
        ...scanner(size),
        totalKg: size.mass,
        drawings,
      }),
    );
  }
  return declareDrawnPart<AutoMovieArchetypeRetailCheckout.Dimension | "slats">(
    {
      family: "retailCheckout",
      units: { ...AutoMovieArchetypeRetailCheckout.UNITS, slats: "" },
      limits: {
        ...RETAIL_CHECKOUT_FIT.checkoutCounter.limits,
        ...(slats === undefined ? {} : {
          slats: countLimit<"slats">(1, "The belt carries at least one load patch.", MOST_COPIES),
        }),
      },
      constraints: RETAIL_CHECKOUT_FIT.checkoutCounter.constraints,
    },
    { ...sized<AutoMovieArchetypeRetailCheckout.Dimension>(AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter, { ...stated, mass }), slats },
    (size) => declareMechanismPart({
      ...counter(size, slats === undefined ? undefined : size.slats),
      totalKg: size.mass,
      drawings,
    }),
  );
}

/** A head on a leaning pistol grip, whose trigger is pressed back toward the grip. */
function scanner(
  size: Size & Readonly<Record<"fall" | "offset", PartMeasure>>,
): Layout {
  const { fall, offset } = size;
  const { headWidth, headHeight, headDepth, handleLean, footHeight, windowWidth, windowHeight } =
    size;
  const neck: PartMeasure = plus(footHeight, size.handleLength);
  const lean: PartMeasure = times(-1, handleLean);
  const front: PartMeasure = times(0.5, headDepth);
  const glass: PartMeasure = plus(front, size.windowThickness);
  const middle: PartMeasure = plus(neck, times(0.5, headHeight));
  const foot: PartMeasure = times(0.5, size.footDiameter);
  const { triggerDepth, triggerHeight } = size;
  // The lever hangs from the top front edge of the leaning handle.
  const root: PartPoint = [0, minus(neck, fall), offset];
  // The finger lies in the bottom of the hollow between its two horns.
  const finger: PartPoint = [
    0,
    minus(root[1], times(0.5, triggerHeight)),
    plus(root[2], times(0.5, triggerDepth)),
  ];
  return {
    members: {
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
          {
            out: [0, handleLean, times(-1, size.handleLength)],
            along: [0, size.handleLength, handleLean],
          },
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
    },
  };
}

/**
 * A body on a recessed plinth, with the belt, the scanner glass and the packing area along its top.
 *
 * `run` drives the belt's moulded grip ribs around the oval course and carries `slat0` and on
 * along the upper side of the belt toward `+X`.
 */
function counter(size: Size, slats: PartMeasure | undefined): Layout {
  const { length, depth, height, toeKick, toeRecess, beltLength, beltWidth, ledgeDepth } = size;
  const x: PartMeasure = times(0.5, length);
  const z: PartMeasure = times(0.5, depth);
  const plate: PartMeasure = minus(height, size.inlayProud);
  const under: PartMeasure = minus(plate, size.topThickness);
  // From the bagging end: the packing area, the scanner glass, then the belt.
  const glass: PartMeasure = minus(x, size.packingLength);
  const head: PartMeasure = minus(glass, size.scannerLength);
  const tail: PartMeasure = minus(head, beltLength);
  const beltRadius: PartMeasure = times(0.5, size.beltThickness);
  const beltLap: PartMeasure = plus(
    times(2, minus(beltLength, size.beltThickness)),
    times(Math.PI, size.beltThickness),
  );
  const wire: PartMeasure = times(0.5, size.wireDiameter);
  const hook: PartMeasure = minus(under, size.baggingRadius, wire);
  const straight: PartMeasure = minus(size.baggingReach, size.baggingRadius);
  const tread = { type: "facing", xyz: [0, 0, 0], ...facing("-x", "+z") } as const;
  const slat = { name: "slat", each: "copy" } as const;
  const ribPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          tread: { frame: tread, accepts: "support" },
          origin: {
            frame: { xyz: [times(0.5, BELT_RIB.height), 0, 0], xyzw: PART_FRAMES.IDENTITY },
            accepts: "support",
          },
        }, {
          tread: {
            ...AutoMovieArchetypeContact.of({
              frame: tread,
              shape: { type: "pad", width: BELT_RIB.pitch, depth: beltWidth },
            }),
            material: "rubber",
          },
        }),
      ),
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: {
              type: "box",
              width: BELT_RIB.height,
              height: beltWidth,
              depth: beltRadius,
            },
            material: "rubber",
            ...MATERIAL_FINISH.rubber,
            weight: { type: "drawing" },
          },
          ports: {
            origin: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
          },
        }),
      ),
    },
    joins: { rib: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "origin"), AutoMovieArchetypePart.ref("body", "origin")) },
    ports: { tread: AutoMovieArchetypePart.ref("mount", "tread") },
    sites: { tread: AutoMovieArchetypePart.ref("mount", "tread") },
  });

  const beltCourse: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "anchor",
    uses: {
      anchor: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
        }),
      ),
      rib: AutoMovieArchetypePart.use(ribPart, {
        course: {
          shape: { type: "oval", radius: beltRadius, lap: beltLap },
          spacing: { most: BELT_RIB.pitch },
          travels: { by: "run", step: "distance", closed: true },
        },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base"), slat: { use: "rib", name: "tread", each: "copy" } },
    sites: { slat: { use: "rib", name: "tread", each: "copy" } },
    controls: { run: { channel: "run" } },
    rig: {
      channels: [{
        id: "run", unit: "m", rest: 0,
        range: slats === undefined ? null : { least: 0, most: beltLength },
      }],
    },
  });

  return {
    members: {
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
      ...(slats === undefined ? {} : { slatRun: {
        joint: {
          type: "slide" as const,
          at: [tail, height, 0],
          turn: facing("+x"),
          range: [0, beltLength],
          drive: "follower" as const,
        },
      } }),
    },
    fixtures: {
      ...(slats === undefined ? {} : {
        loads: {
          on: "slatRun",
          by: { at: [tail, height, 0] },
          part: loadPatches(slats, beltLength, beltWidth),
          ports: { slat },
          sites: { slat },
        },
      }),
      beltCourse: {
        part: beltCourse,
        by: {
          at: [times(0.5, plus(tail, head)), minus(height, beltRadius), 0],
          turn: facing("-z", "-y"),
        },
        controls: { run: "run" },
        ...(slats === undefined ? { sites: { slat }, ports: { slat } } : {}),
      },
    },
    couplings: slats === undefined ? [] : [
      AutoMovieArchetypeCoupling.follow({ id: "slatRunFollows", leader: "run", follower: "slatRun" }),
    ],
  };
}

/** Split the carrying run into numbered contacts in the moving member's frame. */
function loadPatches(
  count: PartMeasure,
  length: PartMeasure,
  depth: PartMeasure,
): IAutoMoviePartAssembly {
  const frame = { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY } as const;
  const width: PartMeasure = { operator: "/", left: length, right: count };
  return repeatedRow(
    "patch",
    AutoMovieArchetypePart.frame(
      { slat: { frame, accepts: "support" } },
      { slat: AutoMovieArchetypeContact.of({ frame, shape: { type: "pad", width, depth } }) },
    ),
    {
      shape: { type: "line", along: "x", align: "min", length, space: "around" },
      count,
      least: 0,
    },
    ["slat"],
  );
}
