import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pieceLeaf } from "../object-parts/pieceLeaf";
import { rodPiece } from "../object-parts/rodPiece";
import { strutBetween } from "../part-templates/strutBetween";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { tripodLegs } from "./tripodLegs";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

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
  const above = (share: IAutoMovieModelDeclaration.IExpression<never>): Measure => plus(headHeight, times(share, column));
  const plateTop: Measure = above(head.plate);
  const lensY: Measure = plus(plateTop, times(0.5, cameraHeight));
  const front: Measure = times(0.5, cameraDepth);

  const hubY: Measure = less(headHeight, times(0.5, legDiameter));
  const pivot: Measure = times(leg.pivot, column);
  const rod: Measure = times(scaled<never>(0.5, leg.rod), legDiameter);
  const reach: Measure = times(0.5, size.spread);
  const legs = tripodLegs({
    pivot: { y: hubY, out: pivot },
    reach,
    radius: times(0.5, legDiameter),
    rod,
    upper: leg.upper,
    lower: leg.lower,
    first: 0,
    matter: TUBES,
  }, kg !== undefined);

  /** A round piece of the lens that begins at a share of the lens's length. */
  const lensPiece = (
    radius: IAutoMovieModelDeclaration.IExpression<never>,
    from: IAutoMovieModelDeclaration.IExpression<never>,
    length: IAutoMovieModelDeclaration.IExpression<never>,
    more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> & { bore?: IAutoMovieModelDeclaration.IExpression<never>; on?: string },
  ): IObjectPart.IPiece =>
    rodPiece(times(radius, lensDiameter), times(length, lensLength), {
      on: "tilt",
      ...more,
      bore: times(more.bore ?? 0, lensDiameter),
      at: [0, lensY, plus(front, times(sum<never>(from, scaled<never>(0.5, length)), lensLength))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  const ring: IObjectPart.Point = [
    0,
    lensY,
    plus(front, times(sum<never>(lens.ring, scaled<never>(0.5, lens.ringLength)), lensLength)),
  ];
  const { tab } = lens;
  const finderSize = [
    times(finder.width, cameraWidth),
    times(finder.height, cameraHeight),
    times(finder.depth, cameraDepth),
  ] as const;
  const eye = [
    times(scaled<never>(-1, finder.aside), cameraWidth),
    plus(plateTop, cameraHeight, times(0.5, finderSize[1])),
    times(scaled<never>(-1, finder.behind), cameraDepth),
  ] as const;

  /** A point of the handle, by its share of the way from the camera's back to its end. */
  const along = (share: IAutoMovieModelDeclaration.IExpression<never>): IObjectPart.Point => [
    less(times(0.5, cameraWidth), times(handle.inset, column)),
    above(difference<never>(difference<never>(head.plate, scaled<never>(0.5, head.thickness)), scaled<never>(handle.fall, share))),
    times(-1, plus(front, times(share, size.handleLength))),
  ];
  const fall: Measure = times(handle.fall, column);
  const sleeveFrom = difference<never>(scaled<never>(handle.sleeveFrom, sum<never>(1, handle.root)), handle.root);
  const sleeveRadius: Measure = { dimension: "radius" };
  const sleeveLength: Measure = times(difference<never>(1, sleeveFrom), { dimension: "length" });
  const barRadius: Measure = times(scaled<never>(0.5, handle.rod), column);
  const sleeve = dressPieces({
    handleSleeve: rodPiece(sleeveRadius, sleeveLength, {
      matter: "rubber",
      bore: { dimension: "bore" },
      sites: {
        panGrip: {
          turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z,
          surface: { type: "span", length: sleeveLength, radius: sleeveRadius },
          matter: "rubber",
        },
      },
    }),
  }, PROP_DETAILS.productionGear);

  const drum: IObjectPart.Point = [0, above(head.drum), 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        hub: rodPiece(plus(pivot, times(0.5, legDiameter)), legDiameter, {
          ...CASTING,
          at: [0, hubY, 0],
        }),
        headBase: rodPiece(times(scaled<never>(0.5, head.base), column), times(head.baseHeight, column), {
          ...CASTING,
          at: [0, above(scaled<never>(0.5, head.baseHeight)), 0],
          on: "pan",
        }),
        // From the base's top to the middle of the drum.
        neck: boxPiece(
          [
            times(head.neck, column),
            times(difference<never>(head.drum, head.baseHeight), column),
            times(head.neck, column),
          ],
          {
            ...CASTING,
            bevel: times(edge.head, column),
            at: [0, above(scaled<never>(0.5, sum<never>(head.drum, head.baseHeight))), 0],
            on: "pan",
          },
        ),
        tiltDrum: rodPiece(times(scaled<never>(0.5, head.drumDiameter), column), times(head.drumWidth, column), {
          ...CASTING,
          at: drum,
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          on: "tilt",
        }),
        tiltPlate: boxPiece([cameraWidth, times(head.thickness, column), cameraDepth], {
          ...CASTING,
          bevel: times(edge.head, column),
          at: [0, above(difference<never>(head.plate, scaled<never>(0.5, head.thickness))), 0],
          on: "tilt",
        }),
        camera: boxPiece([cameraWidth, cameraHeight, cameraDepth], {
          ...HOUSING,
          bevel: times(edge.camera, cameraHeight),
          at: [0, lensY, 0],
          on: "tilt",
        }),
        lens: lensPiece(scaled<never>(0.5, lens.barrel), 0, difference<never>(1, lens.hood), HOUSING),
        lensGlass: lensPiece(scaled<never>(0.5, lens.glass), difference<never>(1, lens.hood), lens.glassThickness, { matter: "glass" }),
        lensHood: lensPiece(0.5, difference<never>(1, lens.hood), lens.hood, { ...HOUSING, bore: scaled<never>(0.5, lens.barrel) }),
        ring: lensPiece(scaled<never>(0.5, lens.ringWidth), lens.ring, lens.ringLength, {
          ...HOUSING,
          bore: sum<never>(scaled<never>(0.5, lens.barrel), lens.clear),
          on: "focusRing",
        }),
        // Its foot is let into the ring by its own bevel.
        focusTab: boxPiece(
          [
            times(tab.width, lensDiameter),
            times(tab.width, lensDiameter),
            times(scaled<never>(tab.length, lens.ringLength), lensLength),
          ],
          {
            ...HOUSING,
            bevel: times(tab.edge, lensDiameter),
            at: [
              0,
              plus(lensY, times(difference<never>(scaled<never>(0.5, sum<never>(lens.ringWidth, tab.width)), tab.edge), lensDiameter)),
              ring[2],
            ],
            on: "focusRing",
          },
        ),
        viewfinder: boxPiece(finderSize, {
          ...HOUSING,
          bevel: times(scaled<never>(edge.finder, finder.height), cameraHeight),
          at: eye,
          on: "tilt",
        }),
        handleRod: {
          ...CASTING,
          ...strutBetween(along(1), along(scaled<never>(-1, handle.root)), barRadius),
          on: "tilt",
        },
      },
      PROP_DETAILS.productionGear,
    ),
    components: {
      ...legs,
      handleSleeve: {
        part: {
          draw: {
            family: "panHandle",
            units: { fall: "m", run: "m", length: "m", radius: "m", bore: "m" },
            laws: { length: { type: "distance", offsets: ["fall", "run"] } },
          },
          bindings: { fall, run: size.handleLength, radius: times(scaled<never>(0.5, handle.sleeve), column), bore: barRadius },
          part: {
            ...pieceLeaf(sleeve.handleSleeve!, kg !== undefined),
            ports: {
              base: {
                // Camera up in the sleeve's frame. Its +Y runs up the rod to the camera.
                frame: {
                  type: "facing",
                  xyz: [0, 0, 0],
                  out: [0, { dimension: "fall" }, times(-1, { dimension: "run" })],
                },
                accepts: "both",
              },
            },
          },
        },
        on: "tilt",
        at: along(scaled<never>(0.5, sum<never>(1, sleeveFrom))),
        sites: { panGrip: "panGrip" },
      },
    },
    moves: {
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
      // The tab on the ring's top leaves the hand one turn: from below.
      focusGrip: bodyGrip(
        ring,
        "z-y",
        times(lens.ringLength, lensLength),
        times(scaled<never>(0.5, lens.ringWidth), lensDiameter),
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
