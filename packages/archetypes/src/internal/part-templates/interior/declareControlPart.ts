import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeControl as Control } from "../../../models/architecture/interior/AutoMovieArchetypeControl";
import { FIXTURE_SIZES } from "../../mounted-fixtures/FIXTURE_SIZES";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { catalogued } from "../mechanism/catalogued";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { leaning } from "../mechanism/leaning";
import { middling } from "../mechanism/middling";
import { plus } from "../mechanism/plus";
import { roundContact } from "../mechanism/roundContact";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/** Declare a ball lever or a selector dial on a panel in the `XY` plane, toward `+Z`. */
export function declareControlPart(params: Control.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "lever" ? lever(params) : dial(params);
}

/** A lever on a shaft, whose arm points up at rest and rises off the panel to its ball. */
function lever(params: Control.ILeverPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, lever: model, turn, reverse, mass, drawings, ...stated } = params;
  const listed = catalogued(Control.LEVERS, model);
  const size = sized<"height" | "rise" | Exclude<Control.LeverDimension, "mass">>(
    { ...listed, height: middling(Control.BANDS.height), rise: FIXTURE_SIZES.lever.rise },
    stated,
  );
  const { height, length, bore, rise } = size;
  const half: PartMeasure = times(0.5, bore);
  const knob: PartMeasure = times(0.5, size.knob);
  const { up, aside } = leaning(length, rise);
  const ball: PartPoint = [0, plus(height, up), plus(half, aside)];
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
          arm: tubeSolid("steel", [times(0.5, size.arm), 0], length, [0, height, half], {
            turn: tilted("x", rise),
            ...heft(3),
          }),
          ball: ballSolid("abs", knob, ball, heft(1)),
        },
        sites: { knob: gripContact(size.knob, knob, ball, facing("+z")) },
      },
    },
    totalKg: mass ?? listed.mass,
    drawings,
  });
}

/** A round head with a bar across it, upright at rest. */
function dial(params: Control.IDialPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, mass = Control.SELECTOR.mass, build, drawings, ...stated } = params;
  const { bezel, barLength, barWidth } = { ...Control.DIAL, ...build };
  const { head: across, proud: out, turn: way } = Control.SELECTOR;
  const { height, head, proud, turn, reverse } = sized<
    "height" | "head" | "proud" | "turn" | "reverse"
  >(
    { height: middling(Control.BANDS.height), head: across, proud: out, turn: way, reverse: way },
    stated,
  );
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
            [times(barWidth, head), times(barLength, head), times(1 - bezel, proud)],
            [0, height, times(0.5 * (1 + bezel), proud)],
            heft(1),
          ),
        },
        sites: { dialFace: roundContact(radius, face, facing("+z")) },
      },
    },
    totalKg: mass,
    drawings,
  });
}
