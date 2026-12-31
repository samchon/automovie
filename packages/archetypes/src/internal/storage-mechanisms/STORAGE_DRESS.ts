import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { pocket } from "../detail-forms/pocket";
import { slab } from "../detail-forms/slab";
import { slabForm } from "../detail-forms/slabForm";

/**
 * A sheet door with six louvres at both ends, folded edges and three knuckles on the side of
 * its hinge, as the single tier locker of the Lyon sheet in {@link STORAGE_MODELS} has them.
 */
const louvred = (hinge: 1 | -1): IDetailForm.Dress => bodies(
  slab("z", [[-0.5, 0.15], [-0.35, 0], [0.35, 0], [0.5, 0.15]],
    [1, -1].map((end): ICellDress.IOpeningRow => {
      const at = scaled<never>(end, 0.44);
      return {
        sections: pocket(0.1, 0.5, [-0.25, 0.25], [difference<never>(at, 0.003), sum<never>(at, 0.003)]),
        count: 6,
        step: [0, scaled<never>(end, -0.014)],
      };
    })),
  ...[-0.38, 0, 0.36].map((at): ICellDress.IBody =>
    ({
      stud: [[0.3, 0], [0.3, 4]],
      toward: "y",
      at: [[scaled<never>(0.5, hinge), scaled<never>(-0.3, hinge)], at, 0.5],
    })),
);

/** A sheet front with folded edges and a frame for its label over the pull. */
const labelled: IDetailForm.Dress = bodies(
  slab("z", [
    [-0.5, 0.15],
    [-0.35, 0],
    [0.35, 0],
    [0.5, 0.15],
  ]),
  {
    ...block([[-0.12, 0.12], [0.24, 0.42], [0.4, 0.6]], "z"),
    openings: [pocket(0.5, 0.6, [-0.105, 0.105], [0.27, 0.39])],
  },
);

/** An angle of folded sheet up Y whose corner stands at that of the case. */
const angle = (x: 1 | -1, z: 1 | -1): IDetailForm.Dress => {
  const outline = ([[1, 1], [-1, 1], [-1, 0.76], [0.76, 0.76], [0.76, -1], [1, -1]] as const)
    .map(([u, v]) => [scaled<never>(z, u), scaled<never>(x, v)] as const);
  return slabForm("y", outline, [
    [0, 1],
    [1, 1],
  ]);
};

const SHARED: readonly IDetailForm.Row[] = [
  [/^pull(-(left|right))?-foot-\d$/, JOINERY_DRESSES.rose],
  [/^pull(-(left|right))?$/, JOINERY_DRESSES.pull],
  [/^(trackLeft|runnerRight)$/, JOINERY_DRESSES.channelLeft],
  [/^(trackRight|runnerLeft)$/, JOINERY_DRESSES.channelRight],
  [/^leg-1$/, angle(1, 1)],
  [/^leg-2$/, angle(-1, 1)],
  [/^leg-3$/, angle(1, -1)],
  [/^leg-4$/, angle(-1, -1)],
  [/^(side-(left|right)|back|roof|bottom|plinth|shelf|box.*)$/, JOINERY_DRESSES.board],
];

const LEFT = louvred(1);
const RIGHT = louvred(-1);
const STEEL: readonly IDetailForm.Row[] = [
  ...SHARED,
  [/^door-left$/, LEFT],
  [/^door-right$/, RIGHT],
  [/^front$/, labelled],
];

/** A single steel door has the same part name on either hinge. */
export const STORAGE_DRESS: Readonly<Record<
  AutoMovieArchetypeStorage.IForm["matter"] | "steelLeft", readonly IDetailForm.Row[]
>> = {
  wood: [...SHARED, [/^(door(-(left|right))?|front)$/, JOINERY_DRESSES.leaf]],
  steel: [...STEEL, [/^door$/, RIGHT]],
  steelLeft: [...STEEL, [/^door$/, LEFT]],
};
