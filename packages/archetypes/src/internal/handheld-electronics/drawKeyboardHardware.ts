import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { KeyboardHardwareKind } from "./KeyboardHardwareKind";
import type { IKeyboardHardwareParams } from "./IKeyboardHardwareParams";
import type { IKeyboardHardwareDrawResult } from "./IKeyboardHardwareDrawResult";
import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";
import { KEYBOARD_HARDWARE_UNITS } from "./KEYBOARD_HARDWARE_UNITS";
import { KEYBOARD_HARDWARE_BANDS } from "./KEYBOARD_HARDWARE_BANDS";
import type { KeyboardHardwareModel } from "./KeyboardHardwareModel";
import { KEYBOARD_HARDWARE_MODELS } from "./KEYBOARD_HARDWARE_MODELS";
import type { KeyboardHardwareDrawContact } from "./KeyboardHardwareDrawContact";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_MARGIN } from "./KEYBOARD_HARDWARE_MARGIN";
import type { KeyboardHardwareFigures } from "./KeyboardHardwareFigures";

/**
 * Draws the original dimensions in metres and builds the base and key
 * contacts.
 */
export function drawKeyboardHardware<Id extends string>(
  kind: KeyboardHardwareKind,
  params: Omit<IKeyboardHardwareParams, "kind">,
  seed: number | undefined,
): IKeyboardHardwareDrawResult<Id> {
  const drawKeyboardHardware: AutoMovieArchetypeDrawSession<KeyboardHardwareDimension> =
    new AutoMovieArchetypeDrawSession<KeyboardHardwareDimension>(
      "keyboard",
      KEYBOARD_HARDWARE_UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<KeyboardHardwareDimension, number>> = drawKeyboardHardware.dimensions(
    KEYBOARD_HARDWARE_BANDS[kind],
  );
  // Each kind is one of Apple's read models whole.
  const model: IDrawModel = drawKeyboardHardware.model<KeyboardHardwareModel>(
    "model",
    params.model,
    KEYBOARD_HARDWARE_MODELS[kind],
  );
  const read: Partial<Record<KeyboardHardwareDimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const d: Record<KeyboardHardwareDimension, number> = {
    width: read.width!,
    depth: read.depth!,
    height: read.height!,
    mass: read.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<KeyboardHardwareDrawContact | Id, KeyboardHardwareDimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: kind,
      draw: drawKeyboardHardware,
    });
  builder.box(
    "base",
    AutoMovieEngineVector3.create(d.width, d.height, d.depth),
    AutoMovieEngineVector3.create(0, d.height / 2, 0),
    {
      color: kind === "laptop" ? "#8a8d91" : "#2c2f33",
    },
  );
  // The key field: five rows deep from a margin at the front, as wide as
  // the base less a margin each side.
  const rows: number = 5 * KEYBOARD_HARDWARE_PITCH;
  const front: number = d.depth / 2 - KEYBOARD_HARDWARE_MARGIN;
  builder.affordance({
    id: "keys",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, front - rows / 2),
    ),
    extent: null,
    width: d.width - 2 * KEYBOARD_HARDWARE_MARGIN,
    depth: rows,
  });
  builder.affordance({
    id: "homeRow",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, front - 2.5 * KEYBOARD_HARDWARE_PITCH),
    ),
    extent: null,
    width: 10 * KEYBOARD_HARDWARE_PITCH,
    depth: KEYBOARD_HARDWARE_PITCH,
  });
  return { builder, d };
}

interface IDrawModel {
  name: KeyboardHardwareModel | undefined;
  figures: KeyboardHardwareFigures;
}
