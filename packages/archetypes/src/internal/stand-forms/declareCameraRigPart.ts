import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { tripodLegs } from "./tripodLegs";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root, sine, cosine, arctangent } = MEASURE;

/** The legs, aluminium tubes whose lower sections are drawn as full rods, kg/m³. */
const TUBES = { matter: "aluminium", kgPerM3: 1690 } as const;

/** The hub and the fluid head, hollow castings with their drags and springs in them, kg/m³. */
const CASTING = { matter: "aluminium", kgPerM3: 1000 } as const;

/**
 * The camera and its lens, hollow housings. With this density the reference rig has its
 * reference mass, kg/m³.
 */
const HOUSING = { matter: "plastic", kgPerM3: 281 } as const;

/** An operator's camera on a fluid head over a tripod, lens toward `+Z`, its handle at `-Z`. */
export function declareCameraRigPart(
  params: AutoMovieArchetypeProductionGear.IPartParams,
  reference: typeof AutoMovieArchetypeProductionGear.REFERENCE.tripodCameraRig,
  { leg, head, handle, lens, finder, edge }: AutoMovieArchetypeProductionGear.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { headHeight, legDiameter, columnDiameter: column } = size;
  const { cameraWidth, cameraHeight, cameraDepth, lensDiameter, lensLength } = size;
  /** A height above the tripod's hub, in column diameters. */
  const above = (share: number): Measure => plus(headHeight, times(share, column));
  const plateTop: Measure = above(head.plate);
  const lensY: Measure = plus(plateTop, times(0.5, cameraHeight));
  const front: Measure = times(0.5, cameraDepth);

  const hubY: Measure = less(headHeight, times(0.5, legDiameter));
  const pivot: Measure = times(leg.pivot, column);
  const rod: Measure = times(leg.rod / 2, legDiameter);
  const reach: Measure = times(0.5, size.spread);
  const legs = tripodLegs({
    pivot: { y: hubY, out: pivot },
    reach,
    radius: times(0.5, legDiameter),
    rod,
    upper: leg.upper,
    lower: leg.lower,
    first: 0,
    // Until the leg hangs straight down from its pivot.
    fold: arctangent(over(less(reach, pivot), less(hubY, rod))),
    matter: TUBES,
  });

  /** A round piece of the lens that begins at a share of the lens's length. */
  const lensPiece = (
    radius: number,
    from: number,
    length: number,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> & { bore?: number; on?: string },
  ): IObjectPart.IPiece =>
    rodPiece(times(radius, lensDiameter), times(length, lensLength), {
      on: "tilt",
      ...more,
      bore: times(more.bore ?? 0, lensDiameter),
      at: [0, lensY, plus(front, times(from + length / 2, lensLength))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  const ring: IObjectPart.Point = [
    0,
    lensY,
    plus(front, times(lens.ring + lens.ringLength / 2, lensLength)),
  ];
  const { tab } = lens;
  const finderSize = [
    times(finder.width, cameraWidth),
    times(finder.height, cameraHeight),
    times(finder.depth, cameraDepth),
  ] as const;
  const eye = [
    times(-finder.aside, cameraWidth),
    plus(plateTop, cameraHeight, times(0.5, finderSize[1])),
    times(-finder.behind, cameraDepth),
  ] as const;

  /** A point of the handle, by its share of the way from the camera's back to its end. */
  const along = (share: number): IObjectPart.Point => [
    less(times(0.5, cameraWidth), times(handle.inset, column)),
    above(head.plate - head.thickness / 2 - handle.fall * share),
    times(-1, plus(front, times(share, size.handleLength))),
  ];
  const fall: Measure = times(handle.fall, column);
  const slope: Measure = times(0.5, arctangent(over(fall, size.handleLength)));
  const sleeveFrom: number = handle.sleeveFrom * (1 + handle.root) - handle.root;
  const barRadius: Measure = times(handle.rod / 2, column);
  const sleeveRadius: Measure = times(handle.sleeve / 2, column);
  const [sine2, cosine2] = [sine(slope), cosine(slope)].map((value) =>
    times(Math.SQRT1_2, value),
  );

  const drum: IObjectPart.Point = [0, above(head.drum), 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...legs.pieces,
        hub: rodPiece(plus(pivot, times(0.5, legDiameter)), legDiameter, {
          ...CASTING,
          at: [0, hubY, 0],
        }),
        headBase: rodPiece(times(head.base / 2, column), times(head.baseHeight, column), {
          ...CASTING,
          at: [0, above(head.baseHeight / 2), 0],
          on: "pan",
        }),
        // From the base's top to the middle of the drum.
        neck: boxPiece(
          [
            times(head.neck, column),
            times(head.drum - head.baseHeight, column),
            times(head.neck, column),
          ],
          {
            ...CASTING,
            bevel: times(edge.head, column),
            at: [0, above((head.drum + head.baseHeight) / 2), 0],
            on: "pan",
          },
        ),
        tiltDrum: rodPiece(times(head.drumDiameter / 2, column), times(head.drumWidth, column), {
          ...CASTING,
          at: drum,
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          on: "tilt",
        }),
        tiltPlate: boxPiece([cameraWidth, times(head.thickness, column), cameraDepth], {
          ...CASTING,
          bevel: times(edge.head, column),
          at: [0, above(head.plate - head.thickness / 2), 0],
          on: "tilt",
        }),
        camera: boxPiece([cameraWidth, cameraHeight, cameraDepth], {
          ...HOUSING,
          bevel: times(edge.camera, cameraHeight),
          at: [0, lensY, 0],
          on: "tilt",
        }),
        lens: lensPiece(lens.barrel / 2, 0, 1 - lens.hood, HOUSING),
        lensGlass: lensPiece(lens.glass / 2, 1 - lens.hood, lens.glassThickness, { matter: "glass" }),
        lensHood: lensPiece(0.5, 1 - lens.hood, lens.hood, { ...HOUSING, bore: lens.barrel / 2 }),
        ring: lensPiece(lens.ringWidth / 2, lens.ring, lens.ringLength, {
          ...HOUSING,
          bore: lens.barrel / 2 + lens.clear,
          on: "focusRing",
        }),
        // Its foot is let into the ring by its own bevel.
        focusTab: boxPiece(
          [
            times(tab.width, lensDiameter),
            times(tab.width, lensDiameter),
            times(tab.length * lens.ringLength, lensLength),
          ],
          {
            ...HOUSING,
            bevel: times(tab.edge, lensDiameter),
            at: [
              0,
              plus(lensY, times((lens.ringWidth + tab.width) / 2 - tab.edge, lensDiameter)),
              ring[2],
            ],
            on: "focusRing",
          },
        ),
        viewfinder: boxPiece(finderSize, {
          ...HOUSING,
          bevel: times(edge.finder * finder.height, cameraHeight),
          at: eye,
          on: "tilt",
        }),
        handleRod: rodBetween(barRadius, along(1), along(-handle.root), { ...CASTING, on: "tilt" }),
        handleSleeve: rodBetween(sleeveRadius, along(1), along(sleeveFrom), {
          matter: "rubber",
          bore: barRadius,
          on: "tilt",
        }),
      },
      PROP_DETAILS.productionGear,
    ),
    moves: {
      ...legs.moves,
      pan: {
        type: "hinge",
        range: [times(-1, size.panTravel), size.panTravel],
        at: [0, headHeight, 0],
      },
      tilt: {
        type: "hinge",
        range: [times(-1, size.tiltUp), size.tiltDown],
        at: drum,
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "pan",
      },
      focusRing: {
        type: "hinge",
        range: [times(-1, size.focusTravel), size.focusTravel],
        at: ring,
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "tilt",
      },
    },
    sites: {
      ...legs.sites,
      panGrip: {
        at: along((1 + sleeveFrom) / 2),
        // Its axis runs up the handle to the camera, and the palm comes from above.
        turn: [times(-1, sine2!), times(-1, cosine2!), sine2!, cosine2!],
        surface: {
          type: "span",
          length: times(
            1 - sleeveFrom,
            root(plus(times(fall, fall), times(size.handleLength, size.handleLength))),
          ),
          radius: sleeveRadius,
        },
        matter: "rubber",
        on: "tilt",
      },
      // The tab on the ring's top leaves the hand one turn: from below.
      focusGrip: bodyGrip(
        ring,
        "z-y",
        times(lens.ringLength, lensLength),
        times(lens.ringWidth / 2, lensDiameter),
        { matter: "plastic", on: "focusRing" },
      ),
      viewfinder: {
        at: [eye[0], eye[1], less(eye[2], times(0.5, finderSize[2]))],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: finderSize[0], depth: finderSize[1] },
        matter: "glass",
        on: "tilt",
      },
    },
  });
}
