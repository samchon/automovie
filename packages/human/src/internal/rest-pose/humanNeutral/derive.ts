import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanChainRings, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral, IAutoMovieHumanNeutralBody, IAutoMovieHumanNeutralForearm, IAutoMovieHumanNeutralHip, IAutoMovieHumanNeutralShoulder } from "@automovie/interface";
import { AutoMovieHumanNeutralAnkle } from "../../../skeleton/AutoMovieHumanNeutralAnkle";
import { AutoMovieHumanNeutralForearm } from "../../../skeleton/AutoMovieHumanNeutralForearm";
import { AutoMovieHumanNeutralHip } from "../../../skeleton/AutoMovieHumanNeutralHip";
import { AutoMovieHumanNeutralKnuckle } from "../../../skeleton/AutoMovieHumanNeutralKnuckle";
import { AutoMovieHumanNeutralShoulder } from "../../../skeleton/AutoMovieHumanNeutralShoulder";
import { AutoMovieHumanNeutralThumbCmc } from "../../../skeleton/AutoMovieHumanNeutralThumbCmc";
import { AutoMovieHumanNeutralTurn } from "../../../skeleton/AutoMovieHumanNeutralTurn";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function derive(
  rings: readonly IAutoMovieHumanChainRings[],
  joints: readonly IAutoMovieHumanJointCentres.IJoint[],
): IAutoMovieHumanNeutral.IOutput {
  const body: IAutoMovieHumanNeutralBody =
    AutoMovieHumanNeutralTurn.body(joints);

  // Each joint's piece names the turn of the bone it owns, parent first.
  const named: Map<string, AutoMovieQuaternionTuple> = new Map();
  const resting: Map<string, number> = new Map();
  const forearms: Map<string, number> = new Map();
  for (const side of ["left", "right"] as const) {
    const shoulder: IAutoMovieHumanNeutralShoulder.IOutput =
      AutoMovieHumanNeutralShoulder.derive(body, rings, side);
    const straight: AutoMovieQuaternionTuple =
      AutoMovieHumanNeutralTurn.straighten(
        body,
        `${side}LowerArm`,
        shoulder.turn,
        shoulder.down,
      );
    const bent: AutoMovieQuaternionTuple =
      AutoMovieHumanNeutralTurn.straighten(
        body,
        `${side}Hand`,
        straight,
        shoulder.down,
      );
    const forearm: IAutoMovieHumanNeutralForearm.IOutput =
      AutoMovieHumanNeutralForearm.derive(
        body,
        side,
        straight,
        bent,
        shoulder.down,
      );
    resting.set(`${side}UpperArm`, shoulder.resting);
    forearms.set(`${side}LowerArm`, forearm.pronation);
    named.set(`${side}UpperArm`, shoulder.turn);
    named.set(`${side}LowerArm`, forearm.lower);
    named.set(`${side}Hand`, forearm.hand);

    // The thumb lies as near the index metacarpal's line as its skin stays
    // out of the hand's, each joint straight on the one before.
    const line: AutoMovieVector3Tuple = AutoMovieHumanNeutralThumbCmc.line(
      body,
      rings,
      side,
      forearm.hand,
    );
    const cmc: AutoMovieQuaternionTuple =
      AutoMovieHumanNeutralThumbCmc.derive(body, side, forearm.hand, line);
    const mcp: AutoMovieQuaternionTuple =
      AutoMovieHumanNeutralTurn.straighten(
        body,
        `${side}ThumbProximal`,
        cmc,
        line,
      );
    named.set(`${side}ThumbMetacarpal`, cmc);
    named.set(`${side}ThumbProximal`, mcp);
    named.set(
      `${side}ThumbDistal`,
      AutoMovieHumanNeutralTurn.straighten(
        body,
        `${side}ThumbDistal`,
        mcp,
        line,
      ),
    );

    // Each finger lies along the hand, the neighbours parted by the least
    // spread at which their skins do not cross.
    const lines: Map<string, AutoMovieVector3Tuple> =
      AutoMovieHumanNeutralKnuckle.lines(
        body,
        rings,
        side,
        forearm.hand,
        shoulder.down,
      );
    for (const finger of AutoMovieHumanNeutralKnuckle.FINGERS) {
      const along: AutoMovieVector3Tuple = lines.get(finger)!;
      const proximal: AutoMovieQuaternionTuple =
        AutoMovieHumanNeutralKnuckle.derive(
          body,
          side,
          finger,
          forearm.hand,
          along,
        );
      const middle: AutoMovieQuaternionTuple =
        AutoMovieHumanNeutralTurn.straighten(
          body,
          `${side}${finger}Intermediate`,
          proximal,
          along,
        );
      named.set(`${side}${finger}Proximal`, proximal);
      named.set(`${side}${finger}Intermediate`, middle);
      named.set(
        `${side}${finger}Distal`,
        AutoMovieHumanNeutralTurn.straighten(
          body,
          `${side}${finger}Distal`,
          middle,
          along,
        ),
      );
    }

    // The leg hangs at the least abduction at which the thighs do not
    // cross, by the shortest turn, keeping its forward knee.
    const hip: IAutoMovieHumanNeutralHip.IOutput =
      AutoMovieHumanNeutralHip.derive(body, rings, side);
    const thigh: AutoMovieQuaternionTuple = hip.turn;
    resting.set(`${side}UpperLeg`, hip.resting);
    named.set(`${side}UpperLeg`, thigh);
    named.set(
      `${side}LowerLeg`,
      AutoMovieHumanNeutralTurn.straighten(
        body,
        `${side}LowerLeg`,
        thigh,
        AutoMovieHumanNeutralTurn.DOWN,
      ),
    );
    named.set(`${side}Foot`, AutoMovieHumanNeutralAnkle.derive(body, side));
  }

  // Everything else rides its parent.
  const turns: Map<string, AutoMovieQuaternionTuple> = new Map();
  const places: Map<string, AutoMovieVector3Tuple> = new Map();
  for (const j of joints) {
    const parent: string | null = j.parent;
    const above: AutoMovieQuaternionTuple =
      parent === null ? [0, 0, 0, 1] : turns.get(parent)!;
    turns.set(j.bone, named.get(j.bone) ?? above);
    places.set(
      j.bone,
      parent === null
        ? j.position
        : AutoMovieHumanSkeletonMath.add(
            places.get(parent)!,
            AutoMovieHumanSkeletonMath.rotate(
              above,
              AutoMovieHumanSkeletonMath.sub(
                j.position,
                body.byBone.get(parent)!.position,
              ),
            ),
          ),
    );
  }

  // The straightened legs change the ankles' height, and the feet stay down.
  const ankles: [string, string] = ["leftFoot", "rightFoot"];
  const fall: number =
    ankles.reduce(
      (a: number, b: string): number =>
        a + body.byBone.get(b)!.position[1] - places.get(b)![1],
      0,
    ) / ankles.length;
  return {
    joints: joints.map(
      (
        j: IAutoMovieHumanJointCentres.IJoint,
      ): IAutoMovieHumanJointCentres.IJoint => {
        const at: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.add(places.get(j.bone)!, [
          0,
          fall,
          0,
        ]);
        const turn: AutoMovieQuaternionTuple = turns.get(j.bone)!;
        const moved: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple = (
          p: AutoMovieVector3Tuple,
        ): AutoMovieVector3Tuple =>
          AutoMovieHumanSkeletonMath.add(at, AutoMovieHumanSkeletonMath.rotate(turn, AutoMovieHumanSkeletonMath.sub(p, j.position)));
        return {
          ...j,
          position: at,
          toward: moved(j.toward),
          tip: j.tip === null ? null : moved(j.tip),
        };
      },
    ),
    turns,
    resting,
    forearms,
  };
}
