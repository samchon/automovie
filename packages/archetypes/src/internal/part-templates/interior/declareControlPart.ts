import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeControl } from "../../../models/architecture/interior/AutoMovieArchetypeControl";
import { authoredLimits } from "../../authored-measures/authoredLimits";
import { CONTROL_LEVER_FIT } from "../../mounted-fixtures/CONTROL_LEVER_FIT";
import { FIXTURE_SIZES } from "../../mounted-fixtures/FIXTURE_SIZES";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { middling } from "../mechanism/middling";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { turning } from "../mechanism/turning";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/** Either signed stop may be at rest. Omission leaves that side to the selected mechanism. */
const STOP = {
  minimum: 0,
  maximum: null,
  unit: "degrees",
  source: "Travel from rest to a stop is nonnegative.",
} as const;

/** Declare a ball lever or a selector dial on a panel in the `XY` plane, toward `+Z`. */
export function declareControlPart(params: AutoMovieArchetypeControl.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "lever" ? lever(params) : dial(params);
}

/** A lever on a shaft, whose arm points up at rest and rises off the panel to its ball. */
function lever(params: AutoMovieArchetypeControl.ILeverPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, lever: model, turn, reverse, mass, drawings, ...stated } = params;
  const listed = AutoMovieArchetypeControl.LEVERS[model ?? "100"];
  const size = sized<AutoMovieArchetypeControl.Dimension>(
    { ...listed, height: middling(AutoMovieArchetypeControl.BANDS.height), rise: FIXTURE_SIZES.lever.rise },
    { ...stated, mass, turn, reverse },
  );
  return declareDrawnPart<AutoMovieArchetypeControl.Dimension>(
    {
      family: "control",
      units: AutoMovieArchetypeControl.UNITS,
      limits: {
        ...authoredLimits<AutoMovieArchetypeControl.Dimension>(AutoMovieArchetypeControl.UNITS, {
          height: "The lever's shaft stands above the floor.",
          length: "The arm reaches from the shaft to the ball.",
          knob: "The ball has a diameter.",
          arm: "The arm has a diameter.",
          hub: "The shaft has a hub.",
          bore: "The hub has depth along the shaft.",
          mass: "The lever has a mass.",
        }),
        rise: CONTROL_LEVER_FIT.rise,
        ...(turn === undefined ? {} : { turn: STOP }),
        ...(reverse === undefined ? {} : { reverse: STOP }),
      },
      constraints: CONTROL_LEVER_FIT.constraints,
    },
    size,
    (bound) => leverAssembly(
      bound,
      turn === undefined ? undefined : bound.turn,
      reverse === undefined ? undefined : bound.reverse,
      drawings,
    ),
  );
}

/** A missing pair of stops allows free rotation. One stated stop closes the other end at rest. */
function leverAssembly(
  size: Readonly<Record<AutoMovieArchetypeControl.Dimension, PartMeasure>>,
  turn: PartMeasure | undefined,
  reverse: PartMeasure | undefined,
  drawings: AutoMovieArchetypeControl.IPartOptions["drawings"],
): IAutoMoviePartAssembly {
  const { height, length, bore, rise } = size;
  const half: PartMeasure = times(0.5, bore);
  const knob: PartMeasure = times(0.5, size.knob);
  const shoulder: PartPoint = [0, height, half];
  const arm = tilted("x", rise);
  return declareMechanismPart({
    members: {
      body: {},
      shaft: {
        joint: {
          type: "hinge",
          at: [0, height, 0],
          turn: facing("+z", "+y"),
          // Without a stop it turns all the way round.
          range:
            turn === undefined && reverse === undefined
              ? "endless"
              : [times(-1, reverse ?? 0), turn ?? 0],
        },
        solids: {
          hub: tubeSolid("steel", [times(0.5, size.hub), 0], bore, [0, height, 0], {
            turn: facing("+z"),
            ...heft(6),
          }),
          arm: tubeSolid("steel", [times(0.5, size.arm), 0], length, shoulder, {
            turn: arm,
            ...heft(3),
          }),
          ball: {
            ...ballSolid("abs", knob, shoulder, heft(1)),
            turn: arm,
            origin: [0, times(-1, length), 0],
            sites: {
              knob: gripContact(size.knob, knob, [0, 0, 0], turning("x", times(-1, rise), facing("+z"))),
            },
          },
        },
      },
    },
    totalKg: size.mass,
    drawings,
  });
}

/** A round head with a bar across it, upright at rest. */
function dial(params: AutoMovieArchetypeControl.IDialPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, mass = AutoMovieArchetypeControl.SELECTOR.mass, build, drawings, ...stated } = params;
  const { bezel, barLength, barWidth } = { ...AutoMovieArchetypeControl.DIAL, ...build };
  const { head: across, proud: out, turn: way } = AutoMovieArchetypeControl.SELECTOR;
  const size = sized<AutoMovieArchetypeControl.Dimension>(
    { height: middling(AutoMovieArchetypeControl.BANDS.height), head: across, proud: out, turn: way, reverse: way },
    { ...stated, mass },
  );
  return declareDrawnPart<AutoMovieArchetypeControl.Dimension>(
    {
      family: "control",
      units: AutoMovieArchetypeControl.UNITS,
      limits: {
        ...authoredLimits<AutoMovieArchetypeControl.Dimension>(AutoMovieArchetypeControl.UNITS, {
          height: "The selector stands above the floor.",
          head: "The head has a diameter.",
          proud: "The head stands off the panel.",
          mass: "The dial has a mass.",
        }),
        turn: STOP,
        reverse: STOP,
      },
    },
    size,
    ({ height, head, proud, turn, reverse, mass }) => {
      const radius: PartMeasure = times(0.5, head);
      const face: PartPoint = [0, height, proud];
      return declareMechanismPart({
        members: {
          body: {},
          dial: {
            joint: {
              type: "hinge",
              at: face,
              turn: facing("+z"),
              range: [times(-1, reverse), turn],
            },
            solids: {
              head: tubeSolid("aluminium", [radius, 0], times(bezel, proud), [0, height, 0], {
                turn: facing("+z"),
                ...heft(3),
              }),
              bar: boxSolid(
                "abs",
                [times(barWidth, head), times(barLength, head), times(minus(1, bezel), proud)],
                [0, height, times(times(0.5, plus(1, bezel)), proud)],
                heft(1),
              ),
            },
            sites: { dialFace: roundContact(radius, face, facing("+z")) },
          },
        },
        totalKg: mass,
        drawings,
      });
    },
  );
}
