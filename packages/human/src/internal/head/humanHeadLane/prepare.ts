import type { AutoMovieHumanSex, IAutoMovieHumanEyeSeat, IAutoMovieHumanHeadComposer, IAutoMovieHumanHeadInputs, IAutoMovieHumanHeadLane, IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadPlacement, IAutoMovieHumanHeadPrior, IAutoMovieHumanNeckSource } from "@automovie/interface";
import { AutoMovieHumanHeadAnchors } from "../../../generation/AutoMovieHumanHeadAnchors";
import { AutoMovieHumanHeadComposer } from "../../../generation/AutoMovieHumanHeadComposer";
import { AutoMovieHumanHeadMedianProfile } from "../../../generation/AutoMovieHumanHeadMedianProfile";
import { AutoMovieHumanHeadNeckScalars } from "../../../generation/AutoMovieHumanHeadNeckScalars";
import { AutoMovieHumanHeadOriginalSources } from "../../../generation/AutoMovieHumanHeadOriginalSources";
import { AutoMovieHumanHeadPose } from "../../../generation/AutoMovieHumanHeadPose";
import { AutoMovieHumanHeadPrior } from "../../../generation/AutoMovieHumanHeadPrior";

import { SEARCH } from "./SEARCH";

export function prepare(
  inputs: IAutoMovieHumanHeadInputs,
  sex: AutoMovieHumanSex,
  neck: IAutoMovieHumanNeckSource.IOutput,
  shared?: IAutoMovieHumanHeadPlacement.IOutput,
): IAutoMovieHumanHeadLane.IPrepared {
  const pose: IAutoMovieHumanHeadPlacement.IOutput =
    shared ?? AutoMovieHumanHeadPose.create(inputs, sex, neck);
  const layout: IAutoMovieHumanHeadLayout = pose.neck.layout;
  const places: IAutoMovieHumanHeadComposer.IPlaces = pose.places;
  const tragion: number = places.tragion!;
  const source: IAutoMovieHumanHeadComposer.IBase =
    AutoMovieHumanHeadComposer.prepare(
      layout,
      inputs.head.earPair,
      neck.bottom[1],
      places,
    );
  const originals: IAutoMovieHumanHeadLane.IPrepared["originals"] =
    AutoMovieHumanHeadOriginalSources.create(
      source,
      inputs.head.earPair,
      places,
    ).request;
  const plan: IAutoMovieHumanHeadLayout = source.layout;
  const face: IAutoMovieHumanHeadPrior.IFace =
    AutoMovieHumanHeadPrior.PRIOR.face;
  const seat: number =
    AutoMovieHumanHeadMedianProfile.profileAt(plan, plan.nasion) -
    face.eyeRecess * plan.scale;
  const eyes: IAutoMovieHumanEyeSeat[] = (["left", "right"] as const).map(
    (side: "left" | "right"): IAutoMovieHumanEyeSeat => ({
      side,
      centre: [
        seat - face.marginForward * plan.scale,
        plan.eye + face.globeRise * plan.scale,
        (side === "left" ? 1 : -1) * plan[side].place,
      ],
      radius: face.radius * plan.scale,
    }),
  );
  return {
    source,
    places,
    originals,
    face: "head.mass",
    search: { phase: 0, from: 0, to: SEARCH },
    radius: plan.neck.radius,
    cap: plan.neck.radius / 2,
    eyes,
    landmarks: AutoMovieHumanHeadAnchors.of(plan, eyes),
    stature: plan.vertex,
    skeleton: {
      neckBase: AutoMovieHumanHeadNeckScalars.axis(source.layout.neck).point(
        neck.bottom[1],
      ),
      occiput: source.guides.axis.at(tragion).origin,
      crown: source.guides.axis.at(plan.vertex).origin,
      neckRadius: plan.neck.radius,
    },
  };
}
