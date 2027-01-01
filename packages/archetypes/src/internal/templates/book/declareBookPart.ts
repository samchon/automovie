import { BOOK_REFERENCE } from "./BOOK_REFERENCE";
import { BOOK_COLORS } from "./BOOK_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeBook } from "../../../templates/props/AutoMovieArchetypeBook";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const COVER_THICKNESS: number = 0.0003;
const PAPER_BULK_KG_PER_M3: number = 380;

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material: "paper" };
}

function paperLeaf(
  width: Measure,
  height: Measure,
  depth: Measure,
  color: string,
  allocated: boolean,
  extraPorts: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {},
  extraSites: Readonly<Record<string, Surface>> = {},
): IAutoMoviePartLeaf {
  const block: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
    matter: allocated
      ? { ...AutoMovieArchetypeMatter.shared("paper"), color }
      : {
          material: "paper",
          color,
          weight: { type: "density", kgPerM3: PAPER_BULK_KG_PER_M3 },
        },
    width,
    height,
    depth,
  });
  return {
    ...block,
    ports: { ...block.ports, ...extraPorts },
    ...(Object.keys(extraSites).length === 0 ? {} : { sites: extraSites }),
  };
}

/** A closed book on its back at the origin, spine at `-X`, with hinge, cover and page joints. */
export function declareBookPart(
  params: AutoMovieArchetypeBook.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeBook.REFERENCE = BOOK_REFERENCE;
  const colors: typeof AutoMovieArchetypeBook.COLORS = BOOK_COLORS;
  const width: Measure = params.width ?? reference.width;
  const length: Measure = params.length ?? reference.length;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const leafThick: Measure = params.leaf ?? reference.leaf;
  const coverThick: Measure = params.cover ?? COVER_THICKNESS;
  const authored: boolean =
    params.width !== undefined ||
    params.length !== undefined ||
    params.thickness !== undefined ||
    params.leaf !== undefined ||
    params.cover !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const coverColor: string = params.colors?.cover ?? colors.cover;
  const pagesColor: string = params.colors?.pages ?? colors.pages;

  const halfWidth: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const spineX: Measure = AutoMovieArchetypeMeasure.product([-0.5, width]);
  const halfThick: Measure = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const halfCover: Measure = AutoMovieArchetypeMeasure.product([0.5, coverThick]);
  const halfLeaf: Measure = AutoMovieArchetypeMeasure.product([0.5, leafThick]);
  const pages: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(thickness, leafThick)]),
    coverThick,
  );
  const halfPages: Measure = AutoMovieArchetypeMeasure.product([0.5, pages]);
  const middle: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([leafThick, pages]),
  ]);
  const outer: Measure = AutoMovieArchetypeMeasure.difference(halfThick, halfCover);
  const lidOffset: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.difference(thickness, coverThick),
    halfThick,
  );
  const negHalfThick: Measure = AutoMovieArchetypeMeasure.product([-0.5, thickness]);

  const backCover: IAutoMoviePartLeaf = paperLeaf(
    width,
    coverThick,
    length,
    coverColor,
    allocated,
    {},
    {
      grip: site(
        [spineX, AutoMovieArchetypeMeasure.difference(halfThick, halfCover), 0],
        [-1, 0, 0],
        [0, 0, 1],
        { type: "span", length, radius: halfThick },
      ),
    },
  );
  const back: IAutoMoviePartLeaf = paperLeaf(width, pages, length, pagesColor, allocated);
  const leaf: IAutoMoviePartLeaf = paperLeaf(
    width,
    leafThick,
    length,
    pagesColor,
    allocated,
    {
      spine: {
        accepts: "both",
        frame: { type: "facing", xyz: [spineX, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
      },
    },
    {
      "page-edge": site([halfWidth, 0, 0], [1, 0, 0], [0, 0, 1], {
        type: "span",
        length,
        radius: halfLeaf,
      }),
    },
  );
  const front: IAutoMoviePartLeaf = paperLeaf(
    width,
    pages,
    length,
    pagesColor,
    allocated,
    {
      spine: {
        accepts: "both",
        frame: {
          type: "facing",
          xyz: [spineX, AutoMovieArchetypeMeasure.product([-1, middle]), 0],
          out: [0, 0, 1],
          along: [1, 0, 0],
        },
      },
      coverMount: {
        accepts: "support",
        frame: {
          type: "facing",
          xyz: [spineX, AutoMovieArchetypeMeasure.difference(lidOffset, middle), 0],
          out: [0, 0, 1],
          along: [1, 0, 0],
        },
      },
    },
    {
      edge: site([halfWidth, 0, 0], [1, 0, 0], [0, 0, 1], {
        type: "span",
        length,
        radius: halfPages,
      }),
    },
  );
  const frontCover: IAutoMoviePartLeaf = paperLeaf(
    width,
    coverThick,
    length,
    coverColor,
    allocated,
    {
      spine: {
        accepts: "both",
        frame: {
          type: "facing",
          xyz: [spineX, AutoMovieArchetypeMeasure.difference(lidOffset, outer), 0],
          out: [0, 0, 1],
          along: [1, 0, 0],
        },
      },
    },
    {
      face: site([0, halfCover, 0], [0, 1, 0], [1, 0, 0], {
        type: "rectangle",
        width,
        depth: length,
      }),
      "cover-edge": site([halfWidth, 0, 0], [1, 0, 0], [0, 0, 1], {
        type: "span",
        length,
        radius: halfCover,
      }),
    },
  );

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    backPagesMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, coverThick, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    hingeMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [spineX, halfThick, 0], out: [0, 0, 1], along: [1, 0, 0] },
    },
    pageMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [spineX, halfThick, 0], out: [0, 0, 1], along: [1, 0, 0] },
    },
  });

  // Ensure unused variable is avoided while keeping exact symmetry reference clear.
  void negHalfThick;

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      backCover: AutoMovieArchetypePart.use(backCover),
      back: AutoMovieArchetypePart.use(back),
      leaf: AutoMovieArchetypePart.use(leaf),
      front: AutoMovieArchetypePart.use(front),
      frontCover: AutoMovieArchetypePart.use(frontCover),
    },
    joins: {
      backCover: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("backCover", "base"),
      ),
      back: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "backPagesMount"),
        AutoMovieArchetypePart.ref("back", "base"),
      ),
      hinge: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("rig", "hingeMount"),
        AutoMovieArchetypePart.ref("front", "spine"),
        [0, 180],
      ),
      cover: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("front", "coverMount"),
        AutoMovieArchetypePart.ref("frontCover", "spine"),
        [0, 180],
      ),
      page: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("rig", "pageMount"),
        AutoMovieArchetypePart.ref("leaf", "spine"),
        [0, 180],
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: {
      hinge: { joint: "hinge" },
      cover: { joint: "cover" },
      page: { joint: "page" },
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("backCover", "grip"),
      face: AutoMovieArchetypePart.ref("frontCover", "face"),
      edge: AutoMovieArchetypePart.ref("front", "edge"),
      "cover-edge": AutoMovieArchetypePart.ref("frontCover", "cover-edge"),
      "page-edge": AutoMovieArchetypePart.ref("leaf", "page-edge"),
    },
  });
}
