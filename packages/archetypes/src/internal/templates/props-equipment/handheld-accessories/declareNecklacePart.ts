import { NECKLACE_BANDS } from "./NECKLACE_BANDS";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeNecklace } from "../../../../templates/props/AutoMovieArchetypeNecklace";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { NECKLACE_DRESS } from "./NECKLACE_DRESS";
import { NECKLACE_FORMS } from "./NECKLACE_FORMS";
import { NECKLACE_SIZES } from "./NECKLACE_SIZES";

type Measure = IObjectPart.Measure;

const { plus, less, most, times } = MEASURE;

/** An elliptical necklace lying in XZ with its back at the origin and pendant toward `+Z`. */
export function declareNecklacePart(
  params: AutoMovieArchetypeNecklace.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeNecklace.BANDS = NECKLACE_BANDS;
  const kind: AutoMovieArchetypeNecklace.Kind = params.kind ?? "chain";
  const form: AutoMovieArchetypeNecklace.IForm = { ...NECKLACE_FORMS[kind], ...params.form };
  const bands = reference[kind];
  const sizes = NECKLACE_SIZES[kind];
  const { size, kg } = ownSizes(
    {
      length: publishedSize(bands.length),
      breadth: publishedSize(bands.breadth),
      disc: publishedSize(bands.disc),
      mass: publishedSize(bands.mass),
      thread: sizes.thread!,
      hold: sizes.hold!,
      discThickness: sizes.discThickness!,
      claspLength: sizes.claspLength ?? 0.012,
    },
    form.clasp === null ? { ...params, claspLength: undefined } : params,
    [params.form?.material, params.form?.clasp],
  );
  const loopColor: string = params.colors?.loop ?? form.color;
  const pendantColor: string = params.colors?.pendant ?? form.pendant;
  const matter = form.material === "fabric" ? "fabric" : "steel";
  const { length, breadth, disc, thread, hold, discThickness, claspLength } = size;

  const semiBreadth: Measure = { dimension: "necklaceSemiBreadth" };
  const semiDepth: Measure = { dimension: "necklaceSemiDepth" };
  const discR: Measure = times(0.5, disc);
  const holdX: Measure = { dimension: "holdAcross" };
  const holdY: Measure = times(-1, { dimension: "holdBack" });

  const pieces: Record<string, IObjectPart.IPiece> = {
    loop: {
      shape: {
        type: "path",
        radius: thread,
        closed: true,
        points: [
          {
            center: { x: 0, y: 0 },
            radii: { x: semiBreadth, y: semiDepth },
            from: -90,
            to: 270,
            segments: 24,
          },
        ],
      },
      matter,
      color: loopColor,
      mount: [0, times(-1, semiDepth), 0],
      ports: { pendant: placedPort({ at: [0, semiDepth, 0] }) },
      sites: {
        leftGrip: {
          at: [holdX, holdY, 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
          surface: { type: "span", length: times(2, thread), radius: thread },
          matter,
        },
        rightGrip: {
          at: [times(-1, holdX), holdY, 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Z,
          surface: { type: "span", length: times(2, thread), radius: thread },
          matter,
        },
      },
      turn: tilted("x", 90),
      ...(params.matter !== undefined ? { yields: { type: "cord", matter: params.matter } } : {}),
    },
    pendant: rodPiece(discR, discThickness, {
      matter: "steel",
      color: pendantColor,
      from: AutoMovieArchetypePart.ref("loop", "pendant"),
      mount: [0, times(-1, discR), 0],
      sites: {
        face: {
          at: [0, 0, 0],
          surface: { type: "round", radius: discR },
          matter: "steel",
        },
      },
    }),
  };

  const clasp: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const closing = form.clasp;
  if (closing !== null) {
    const bodyR: Measure = times(closing.body, claspLength);
    const gateR: Measure = times(closing.gate, claspLength);
    const gateLen: Measure = times(
      most(less(closing.tip, closing.hinge), less(closing.hinge, closing.tip)), claspLength,
    );
    const gateMidX: Measure = times(0.5, times(plus(closing.hinge, closing.tip), claspLength));
    clasp["claspBody"] = rodPiece(bodyR, claspLength, {
      matter: "steel",
      color: loopColor,
      turn: OBJECT_TURNS.Y_TO_POS_X,
    });
    clasp["claspGate"] = rodPiece(gateR, gateLen, {
      matter: "steel",
      color: loopColor,
      at: [gateMidX, bodyR, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "clasp",
    });
    moves["clasp"] = {
      type: "hinge",
      at: [times(closing.hinge, claspLength), bodyR, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      range: [0, closing.opening],
    };
  }

  const inner: IAutoMoviePartAssembly = declareObjectPart({
    kg: kg === undefined ? undefined : "allocated",
    pieces: dressPieces(pieces, NECKLACE_DRESS),
    sites: {
      wear: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter,
      },
      mouth: {
        at: [0, 0, thread],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: less(breadth, times(2, thread)),
          depth: less(times(2, semiDepth), times(2, thread)),
        },
        matter,
      },
    },
  });

  // Only the loop needs the ellipse solution. The clasp turns in the
  // necklace's own frame and shares the measured mass with that loop.
  return declareObjectPart({
    kg,
    pieces: dressPieces(clasp, NECKLACE_DRESS),
    moves,
    ...(closing === null ? {
      rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) },
    } : {}),
    components: {
      body: {
        part: {
          part: inner,
          bindings: {
            necklaceLength: length,
            necklaceBreadth: breadth,
            holdAngle: hold,
          },
          draw: {
            family: kind === "chain" ? "necklace" : "neckMedal",
            units: {
              necklaceLength: "m",
              necklaceBreadth: "m",
              necklaceSemiBreadth: "m",
              necklaceSemiDepth: "m",
              holdAngle: "degrees",
              holdAcross: "m",
              holdBack: "m",
            },
            laws: {
              holdAcross: {
                type: "projection", length: "necklaceSemiBreadth", angle: "holdAngle", axis: "across",
              },
              holdBack: {
                type: "projection", length: "necklaceSemiDepth", angle: "holdAngle", axis: "along",
              },
              necklaceSemiBreadth: {
                operator: "*",
                left: 0.5,
                right: { dimension: "necklaceBreadth" },
              },
              necklaceSemiDepth: {
                type: "solve",
                measure: {
                  outline: [
                    {
                      center: { x: 0, y: 0 },
                      radii: {
                        x: { dimension: "necklaceSemiBreadth" },
                        y: { dimension: "necklaceSemiDepth" },
                      },
                      from: 0,
                      to: 360,
                    },
                  ],
                },
                value: { dimension: "necklaceLength" },
                // No ellipse is shorter than four times one of its semi-axes.
                minimum: 0,
                maximum: {
                  operator: "*",
                  left: 0.25,
                  right: { dimension: "necklaceLength" },
                },
              },
            },
          },
        },
        sites: Object.fromEntries(Object.keys(inner.sites ?? {}).map((id) => [id, id])),
      },
    },
  });
}
