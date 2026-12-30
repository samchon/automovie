import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/**
 * A shut round case on its base, its lid hinged behind the `-Z` edge with a mirror inside.
 *
 * @param size The shut case, metres.
 * @param build What it is made to, in shares and degrees.
 * @param lid The name of the lid's hinge, which every place on the lid rides.
 * @param colors The colors of the case, of what lies in its pan and of the mirror.
 */
export function clamshellPieces(
  { diameter, thickness }: Readonly<Record<"diameter" | "thickness", Measure>>,
  build: AutoMovieArchetypeCompactMirror.IClamshellBuild,
  lid: string,
  colors: Readonly<Record<"case" | "pan" | "glass", string>>,
): IClamshellPieces {
  const { knuckle } = build;
  const radius: Measure = scaled<string>(0.5, diameter);
  const half: Measure = scaled<string>(0.5, thickness);
  const quarter: Measure = scaled<string>(0.25, thickness);
  const chamfer: Measure = scaled<string>(build.chamfer, thickness);
  const inner: Measure = difference<string>(radius, scaled<string>(2, chamfer));
  const pan: Measure = difference<string>(radius, scaled<string>(3, chamfer));
  const panHeight: Measure = scaled<string>(build.pan, thickness);
  const glass: Measure = scaled<string>(build.glass, thickness);
  // The lid's rim ends where its cover begins, and the mirror lies under that cover.
  const cover: Measure = scaled<string>(0.75, thickness);
  const axis: Measure = scaled<string>(
    -1,
    sum<string>(radius, scaled<string>(knuckle.behind, chamfer)),
  );
  const leaf: Measure = difference<string>(scaled<string>(difference<never>(knuckle.leaf, 1), radius), axis);
  const plastic = { matter: "plastic", color: colors.case } as const;
  const rim = (at: Measure, on?: string): IObjectPart.IPiece =>
    rodPiece(radius, quarter, {
      ...plastic,
      bore: inner,
      at: [0, sum<string>(at, scaled<string>(0.5, quarter)), 0],
      ...(on !== undefined ? { on } : {}),
    });
  const pieces: Record<string, IObjectPart.IPiece> = {
    baseFloor: turnedPiece(
      [
        { y: 0, radius: difference<string>(radius, chamfer) },
        { y: chamfer, radius },
        { y: quarter, radius },
      ],
      plastic,
    ),
    baseRim: rim(quarter),
    pan: rodPiece(pan, panHeight, {
      matter: "plastic",
      color: colors.pan,
      at: [0, sum<string>(quarter, scaled<string>(0.5, panHeight)), 0],
    }),
    lidRim: rim(half, lid),
    lidCover: turnedPiece(
      [
        { y: 0, radius },
        { y: difference<string>(quarter, chamfer), radius },
        { y: quarter, radius: difference<string>(radius, chamfer) },
      ],
      { ...plastic, on: lid, at: [0, cover, 0] },
    ),
    mirror: rodPiece(pan, glass, {
      matter: "glass",
      color: colors.glass,
      roughness: 0,
      on: lid,
      at: [0, difference<string>(cover, scaled<string>(0.5, glass)), 0],
    }),
  };
  // Two knuckles of the base hold the one of the lid between them.
  const apart = sum<never>(knuckle.width, knuckle.play);
  for (const [name, place] of [["Left", apart], ["Right", scaled<never>(-1, apart)], ["Lid", 0]] as const) {
    const on = name === "Lid" ? { on: lid } : {};
    const width: Measure = scaled<string>(knuckle.width, radius);
    const x: Measure = scaled<string>(place, radius);
    pieces[`hinge${name}`] = rodPiece(chamfer, width, {
      ...plastic,
      ...on,
      at: [x, half, axis],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
    pieces[`hinge${name}Leaf`] = boxPiece([width, chamfer, leaf], {
      ...plastic,
      ...on,
      at: [
        x,
        sum<string>(half, scaled<string>(name === "Lid" ? 0.5 : -0.5, chamfer)),
        sum<string>(axis, scaled<string>(0.5, leaf)),
      ],
    });
  }
  const tabWidth: Measure = scaled<string>(build.tab, diameter);
  const tabDepth: Measure = scaled<string>(build.tabDepth, thickness);
  const tabFoot: Measure = scaled<string>(difference<never>(1, build.tabRoot), radius);
  const tabHeight: Measure = scaled<string>(0.625, thickness);
  pieces["tab"] = boxPiece([tabWidth, quarter, tabDepth], {
    ...plastic,
    on: lid,
    at: [0, tabHeight, sum<string>(tabFoot, scaled<string>(0.5, tabDepth))],
    bevel: scaled<string>(0.3, quarter),
  });
  return {
    pieces,
    hinge: {
      type: "hinge",
      range: [0, build.opening],
      at: [0, half, axis],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
    },
    sites: {
      grip: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: difference<string>(radius, chamfer) },
        matter: "plastic",
      },
      face: {
        at: [0, difference<string>(cover, glass), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: pan },
        matter: "glass",
        on: lid,
      },
      tab: {
        at: [0, tabHeight, sum<string>(tabFoot, tabDepth)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: tabWidth, depth: quarter },
        matter: "plastic",
        on: lid,
      },
      pan: {
        at: [0, sum<string>(quarter, panHeight), 0],
        surface: { type: "round", radius: pan },
        matter: "plastic",
      },
    },
  };
}

interface IClamshellPieces {
  readonly pieces: Record<string, IObjectPart.IPiece>;

  /** Opens the lid upward and back, 0 while it is shut. */
  readonly hinge: IObjectPart.IMove;

  /** The hold from below, the mirror, the tab that lifts the lid and the top of the pan. */
  readonly sites: Readonly<Record<"grip" | "face" | "tab" | "pan", IObjectPart.ISite>>;
}
