import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeBathtub } from "../../../templates/architecture/AutoMovieArchetypeBathtub";
import { BATHTUB_CONSTANTS } from "./BATHTUB_CONSTANTS";
const { BATHTUB_BANDS, BATHTUB_COLORS, BATHTUB_REFERENCE, BATHTUB_UNITS } = BATHTUB_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const TUB_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Declare a bath along the wall at `Z = 0`, whose bather leans on its `-X` end. */
export function declareBathtubPart(
  params: AutoMovieArchetypeBathtub.IPartParams = {},
): IAutoMoviePartAssembly {
  const b = BATHTUB_BANDS;
  const val = (x: { readonly value?: number; readonly minimum?: number; readonly maximum?: number } | undefined, fallback: number): number => (x && "value" in x && typeof x.value === "number" ? x.value : fallback);
  const color = params.colors?.body ?? BATHTUB_COLORS.body;
  const specimen = params.source === "specimen";
  const length: M = params.length ?? (specimen ? { dimension: "length" } : val(b.length, 1.524));
  const width: M = params.width ?? (specimen ? { dimension: "width" } : val(b.width, 0.762));
  const rim: M = params.rim ?? (specimen ? { dimension: "rim" } : val(b.rim, 0.362));
  const wellDepth: M = params.wellDepth ?? (specimen ? { dimension: "wellDepth" } : BATHTUB_REFERENCE.wellDepth);
  const wellLength: M = params.wellLength ?? (specimen ? { dimension: "wellLength" } : val(b.wellLength, 1.14));
  const wellWidth: M = params.wellWidth ?? (specimen ? { dimension: "wellWidth" } : val(b.wellWidth, 0.508));
  const waterDepth: M | undefined = params.waterDepth;
  const mass: M = params.mass ?? (specimen ? { dimension: "mass" } : val(b.mass, 150));

  const halfL: M = mul([0.5, length]);
  const wellHalfL: M = mul([0.5, wellLength]);
  const midZ: M = mul([0.5, width]);
  const floor: M = diff(rim, wellDepth);
  const side: M = mul([0.5, diff(width, wellWidth)]);
  const wallH: M = wellDepth;
  const outer = AutoMovieArchetypeOutline.rectangle({ width: length, height: width, middle: [0, midZ] });
  const hole = AutoMovieArchetypeOutline.rectangle({ width: wellLength, height: wellWidth, middle: [0, midZ] });

  const sites = {
    edge: AutoMovieArchetypeContact.edge({ length, frame: place([0, rim, width], [0, 1, 0], [1, 0, 0]) }),
    top: AutoMovieArchetypeContact.pad({ width: length, depth: side, frame: place([0, rim, diff(width, mul([0.5, side]))], [0, 1, 0], [1, 0, 0]) }),
    bottom: AutoMovieArchetypeContact.pad({ width: wellLength, depth: wellWidth, frame: place([0, floor, midZ], [0, 1, 0], [1, 0, 0]) }),
    seat: AutoMovieArchetypeContact.seat({ width: wellWidth, depth: wellHalfL, frame: place([0, floor, midZ], [0, 1, 0], [0, 0, -1]) }),
    backrest: AutoMovieArchetypeContact.pad({ width: wellWidth, depth: wellDepth, frame: place([mul([-1, wellHalfL]), sum([floor, mul([0.5, wellDepth])]), midZ], [1, 0, 0], [0, 0, 1]) }),
  };

  const leaf = (shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"], share: number, drawing?: IAutoMoviePartLeaf["drawing"]) =>
    AutoMovieArchetypePart.leaf({
      element: { shape, material: "castIron", color, weight: { type: "allocated", share } },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(drawing === undefined ? {} : { drawing }),
    });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ length, width, rim, wellDepth, wellLength, wellWidth, waterDepth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  void halfL;

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeBathtub.Dimension>({
      family: "bathtub",
      units: BATHTUB_UNITS,
      ...(specimen ? {} : { bands: BATHTUB_BANDS }),
      fixed: numeric,
      constraints: [
        AutoMovieArchetypeDraw.constraint({
          terms: { length: 1, wellLength: -1 },
          minimum: 0,
          reason: "The well lies inside the bath.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { width: 1, wellWidth: -1 },
          minimum: 0,
          reason: "The well lies inside the bath.",
        }),
      ],
      limits: {
        length: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, null, "Bath length.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        width: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, null, "Bath width.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        rim: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, null, "Bath rim height.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        wellDepth: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, null, "Bath well depth.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        wellLength: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, "length", "The well lies inside the bath.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        wellWidth: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("m", 0, "width", "The well lies inside the bath.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
        mass: AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeBathtub.Dimension>("kg", 0, null, "Bath mass.", { open: "minimum", ...(specimen ? { required: true as const } : {}) }),
      },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            floor: { frame: place([0, mul([0.5, floor]), midZ]), accepts: "support" },
            walls: { frame: place([0, floor, 0], [0, 1, 0], [1, 0, 0]), accepts: "support" },
            edge: { frame: sites.edge.frame, accepts: "support" },
            top: { frame: sites.top.frame, accepts: "support" },
            bottom: { frame: sites.bottom.frame, accepts: "support" },
            seat: { frame: sites.seat.frame, accepts: "support" },
            backrest: { frame: sites.backrest.frame, accepts: "support" },
          },
          sites,
        ),
      ),
      floor: AutoMovieArchetypePart.use(leaf({ type: "box", width: length, height: floor, depth: width }, 50, params.drawings?.["body-floor"] ?? TUB_DRAWING)),
      walls: AutoMovieArchetypePart.use(leaf({ type: "extrusion", outer, holes: [hole], depth: wallH }, 22, params.drawings?.["body-walls"])),
    },
    joins: {
      floor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "floor"), AutoMovieArchetypePart.ref("floor", "origin")),
      walls: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "walls"), AutoMovieArchetypePart.ref("walls", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
      bottom: AutoMovieArchetypePart.ref("frame", "bottom"),
      seat: AutoMovieArchetypePart.ref("frame", "seat"),
      backrest: AutoMovieArchetypePart.ref("frame", "backrest"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
      bottom: AutoMovieArchetypePart.ref("frame", "bottom"),
      seat: AutoMovieArchetypePart.ref("frame", "seat"),
      backrest: AutoMovieArchetypePart.ref("frame", "backrest"),
    },
    totalKg: mass,
  });
}
