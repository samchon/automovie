import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { createCameraArchetype } from "./createCameraArchetype";
import { createPhoneArchetype } from "./createPhoneArchetype";
import { createRadioArchetype } from "./createRadioArchetype";
import { createRemoteArchetype } from "./createRemoteArchetype";
import { createTabletArchetype } from "./createTabletArchetype";

/** A saved phone, camera, remote, tablet or two-way radio. */
export function createDeviceArchetype(
  params: AutoMovieArchetypeDevice.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDevice.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  switch (params.kind) {
    case "camera":
      return createCameraArchetype(params, seed);
    case "tablet":
      return createTabletArchetype(params, seed);
    case "walkieTalkie":
      return createRadioArchetype(params, seed);
    case "phone":
      return createPhoneArchetype(params, seed);
    case "remote":
      return createRemoteArchetype(params, seed);
  }
}
