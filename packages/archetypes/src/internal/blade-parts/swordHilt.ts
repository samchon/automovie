import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { drawSwordCup } from "../stage-prop-geometry/drawSwordCup";
import { swordDress } from "../stage-prop-geometry/swordDress";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A guard, a grip and a pommel that hang from the blade's shoulder at the origin, and a bow
 * before the knuckles where the kind has one.
 *
 * @param length From the guard's blade side to the pommel's end, metres.
 */
export function swordHilt(
  kind: AutoMovieArchetypeSword.Kind,
  shape: AutoMovieArchetypeSword.IShape,
  length: Measure,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { bow, guardHeight } = shape;
  const pommel: Measure = shape.cap ?? times(2, shape.pommel);
  const grip: Measure = less(length, plus(guardHeight, pommel));
  const hand: IObjectPart.Point = [0, less(times(-1, guardHeight), times(0.5, grip)), 0];
  const end: IObjectPart.Point = [0, less(times(0.5, pommel), length), 0];
  const hold = bodyGrip(hand, "y-z", grip, times(0.5, shape.grip), { matter: "leather" });
  // Across the wheel's bosses and across the flattened sabre knob, in radii.
  const across = kind === "armingSword" ? 0.66 : kind === "sabre" ? 0.86 : 1;
  const pieces: Record<string, IObjectPart.IPiece> = {
    guard: guardPiece(shape),
    grip: rodPiece(times(0.5, shape.grip), grip, { matter: "leather", at: hand }),
    pommel:
      shape.cap !== null
        ? rodPiece(shape.pommel, shape.cap, { matter: "steel", at: end })
        : across === 1
          ? ballPiece(shape.pommel, { matter: "steel", at: end })
          : {
              matter: "steel",
              at: end,
              shape: {
                type: "ellipsoid",
                radii: { x: times(across, shape.pommel), y: shape.pommel, z: shape.pommel },
              },
            },
  };
  if (bow !== null) {
    const knee: IObjectPart.Point = [0, times(times(-1, bow.knee), length), bow.reach];
    pieces["bow"] = rodBetween(bow.radius, knee, [0, times(-0.5, guardHeight), bow.reach], {
      matter: "steel",
    });
    pieces["bowEnd"] = rodBetween(bow.radius, [0, end[1], shape.pommel], knee, {
      matter: "steel",
    });
  }
  return {
    pieces: dressPieces(pieces, swordDress(kind, shape)),
    sites: {
      grip: hold,
      // The little finger lies toward the blade.
      ...(shape.reverse
        ? { reverseGrip: { ...hold, turn: OBJECT_TURNS.DOWN_FACING_NEG_Z } }
        : {}),
    },
  };
}

function guardPiece(shape: AutoMovieArchetypeSword.IShape): IObjectPart.IPiece {
  const { guard, guardHeight, cupDepth } = shape;
  const radius: Measure = times(0.5, guard);
  switch (shape.guardForm) {
    case "cross":
      return boxPiece([shape.guardWidth, guardHeight, guard], {
        matter: "steel",
        at: [0, times(-0.5, guardHeight), 0],
      });
    case "disc":
      return rodPiece(radius, guardHeight, { matter: "steel", at: [0, times(-0.5, guardHeight), 0] });
    case "cup": {
      // The bowl opens toward the pommel and closes round the grip's end.
      const top: Measure = times(0.5, plus(radius, times(0.5, shape.grip)));
      return {
        ...turnedPiece(
          [
            { y: times(-1, cupDepth), radius, bore: less(radius, guardHeight) },
            { y: times(-1, guardHeight), radius: top, bore: times(0.5, shape.grip) },
            { y: 0, radius: less(top, guardHeight) },
          ],
          { matter: "steel" },
        ),
        drawing: drawSwordCup(shape)[0]!.form,
      };
    }
  }
}
