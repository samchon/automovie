import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { crowned } from "../detail-forms/crowned";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { ribbed } from "../detail-forms/ribbed";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";
import { lens } from "./lens";

/** What each part of the bus shows in high detail. */
export const TRANSIT_BUS_DRESS: readonly IDetailForm.Row[] = [
  [/^roof$/, crowned("z", [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45])],
  [/^air-conditioning$/, BODY_DRESS.cooler],
  [/^bumper-/, BODY_DRESS.bumper],
  [/^(lamp|indicator)-/, lens("z")],
  [/^end-lower-/, framed("z", 0.05)],
  [/^end-window-/, pane("z")],
  // The skirt lip, the rub rail at bumper height and the ledge under the windows.
  [/^(street|curb)-(sill|arch)(?:-|$)/, ribbed("x", [[-0.5, -0.45], [-0.12, -0.02], [0.45, 0.5]])],
  [/^(street|curb)-header$/, ribbed("x", [[-0.5, -0.38], [0.38, 0.5]], [-0.3, -0.1, 0.1, 0.3])],
  [/^(street|curb)-post$/, BODY_DRESS.cover],
  [/Door(Follower)?-panel$/, framed("x", 0.08)],
  [/Door(Follower)?-window$/, pane("x")],
  [/Door(Follower)?-cap$/, framed("x", 0.12)],
  [/^(?:(?:street|curb)-\d+-support|driver-pedestal)$/, BODY_DRESS.pedestal],
  [/^(?:(?:street|curb)-\d+|driver)-cushion/, softPad("y")],
  [/^(?:(?:street|curb)-\d+|driver)-back/, softPad("z")],
  [/^pedal-/, BODY_DRESS.treadle],
  [/^tyre-/, WHEEL_DRESS.disc],
  [/^hub-/, WHEEL_DRESS.hub],
  [/^steering-rim$/, ROUND_DRESSES.ring],
  [/^strap-collar$/, WHEEL_DRESS.collar],
  [/^fare-reader$/, BODY_DRESS.console],
];
