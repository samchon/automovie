import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionWidth,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { AutoMovieHumanConicSection as S } from "./AutoMovieHumanConicSection";

/**
 * A part that leaves another part's end: both lofts run past each other and the
 * engine merges them along the curve where they cross, under a G2 blend.
 *
 * The parent's own family closes as a dome past the last place its skin shows
 * (`IFamily.tips`): a palm between the fingers, a forefoot between the toes. Each child is lofted
 * back along its own bone into the parent and closes there (`extend`). The
 * dome's skin left between two children is the web, and the blend round each
 * child is its knuckle, its side of the web and its flexion crease (`merge`).
 * Nothing else is authored: a web's depth is the dome's height between its two
 * digits, and it moves with either of them.
 *
 * The same three steps build a hand's fingers, a foot's toes and a thumb on its
 * hand. HM08, the base mesh MakeHuman and MPFB2 share, draws the same
 * arrangement as quads: the lines of a digit's back and of its pulp run on into
 * its limb, and the lines of its two sides turn back in the web to its
 * neighbour. Here the first pair crosses the blend and the second lies on the
 * dome.
 */
export namespace AutoMovieHumanRootMerge {
  /** A child's end inside its parent. */
  export interface IRoot {
    /**
     * The station the child's own sections are carried back to, mm: before its
     * first knot, beside its joint with the parent.
     */
    station: number;

    /**
     * The reaches of the section there as shares of the child's first section's:
     * toward `+u`, `+v`, `-u` and `-v`. Under 1 the side dives under the
     * parent's skin.
     */
    reach: [number, number, number, number];

    /** How far behind that station the buried end closes, mm. */
    bury: number;
  }

  /**
   * The child carried back along its own course into the parent and closed
   * there.
   */
  export function extend(
    family: IAutoMovieHumanConicLoft.IFamily,
    root: IRoot,
  ): IAutoMovieHumanConicLoft.IFamily {
    const at: number[] = S.offsets(family.layout).at;
    const share: Map<number, number> = new Map();
    let quarter: number = 0;
    family.layout.anchors.forEach(
      (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
        if (anchor.kind !== "u" && anchor.kind !== "v") return;
        share.set(
          anchor.kind === "u" ? at[k]! : at[k]! + 1,
          root.reach[quarter]!,
        );
        ++quarter;
      },
    );
    return {
      ...family,
      knots: [root.station, ...family.knots],
      values: family.values.map((row: number[], k: number): number[] => [
        row[0]! * (share.get(k) ?? 1),
        ...row,
      ]),
      tips: [
        {
          from: root.station,
          tip: root.station - root.bury,
          covered: true,
          rings: RINGS,
        },
        family.tips?.[1] ?? null,
      ],
    };
  }

  /** What one merge joins. */
  export interface IMerge {
    /** The merge's name. */
    name: string;

    /** The parent's subtree. */
    host: IAutoMovieConstructionNode;

    /** The parent's face the child leaves. */
    hostFace: string;

    /** The child's leaf. */
    part: IAutoMovieConstructionNode;

    /** The child's face. */
    partFace: string;

    /**
     * The blend's chord on each side of the crossing, mm, at the child's phases
     * `2 pi k / n`: wide where the child runs on from its parent, as over a
     * knuckle, narrow in a web.
     */
    chords: readonly number[];

    /** Whether the child is the reflected one, whose phases run the other way. */
    mirrored: boolean;

    /** Columns round the blend; absent, a digit's 96. A multiple of 4. */
    columns?: number;

    /** Rows of the blend from rail to rail; absent, a digit's 8. */
    rows?: number;
  }

  /** One child merged onto its parent. */
  export function merge(props: IMerge): IAutoMovieConstructionNode {
    const n: number = props.chords.length;
    const width: IAutoMovieConstructionWidth = {
      type: "chords",
      values: props.chords.map(
        (_: number, k: number): number =>
          props.chords[props.mirrored ? (n - k) % n : k]! / 1000,
      ),
    };
    return {
      type: "join",
      kind: "merge",
      name: props.name,
      host: props.host,
      part: props.part,
      seed: {
        type: "search",
        partFace: props.partFace,
        hostFace: props.hostFace,
        phase: 0,
        phases: SEARCH_PHASES,
        from: 0,
        to: SEARCH_TO,
      },
      parameter: { type: "phase" },
      partWidth: width,
      hostWidth: width,
      continuity: "G2",
      count: props.columns ?? COLUMNS,
      rows: props.rows ?? ROWS,
      tolerance: TOLERANCE_M,
      grazing: GRAZING_RAD,
    };
  }

  /** Rings a buried end is meshed in. */
  const RINGS: number = 40;

  /** Columns and rows of a blend. */
  const COLUMNS: number = 96;
  const ROWS: number = 8;

  /** Station lines the seed's search walks, and the share of the child it ends at. */
  const SEARCH_PHASES: number = 16;
  const SEARCH_TO: number = 0.7;

  /** Largest gap accepted between the two surfaces at a traced point, metres. */
  const TOLERANCE_M: number = 1e-6;

  /** Least angle between the two surfaces along the crossing, radians. */
  const GRAZING_RAD: number = 0.02;
}
