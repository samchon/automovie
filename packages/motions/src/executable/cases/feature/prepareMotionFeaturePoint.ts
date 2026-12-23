import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/** Name the retained observation without reconstructing any frames. */
export function prepareMotionFeaturePoint(
  place: IMotionFeaturePoint,
  first: string,
): IAutoMovieCompilerMotion.ComparisonFrame {
  switch (place.type) {
    case "world":
      return { ...place, type: "point" };
    case "site":
      return { type: "site", performer: place.prop, path: [place.site] };
    case "root":
      return { type: "root", entity: place.subject ?? first };
    case "mass":
      return { type: "centerOfMass", performer: place.subject ?? first };
    case "joint":
      return { type: "joint", performer: place.subject ?? first, path: [place.bone] };
    case "socket":
    case "region":
      return {
        type: "site", performer: place.subject ?? first,
        path: [place.type === "socket" ? place.socket : place.region],
      };
  }
}

/** Keypoints already include joints. The prop reader owns its own sites. */
export namespace prepareMotionFeaturePoint {
  export function sites(
    promises: readonly IMotionFeaturePromise[],
    first: string,
  ): IAutoMoviePerformanceReader.IFrameRequest[] {
    const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [];
    function add(place: IMotionFeaturePoint): void {
      if (place.type !== "region" && place.type !== "socket") return;
      const frame = prepareMotionFeaturePoint(place, first);
      if (frame.type === "site" && !frames.some((row) =>
        row.performer === frame.performer && row.path[0] === frame.path[0]))
        frames.push(frame);
    }
    for (const promise of promises) {
      if (promise.type === "meet" || promise.type === "apart" || promise.type === "touches" || promise.type === "widest") {
        add(promise.a);
        add(promise.b);
      } else if (promise.type === "past") {
        add(promise.point);
        add(promise.of);
      } else if (promise.type === "turned") {
        add(promise.point);
        add(promise.of);
        add(promise.about.point);
      } else if (promise.type === "circles") {
        add(promise.point);
        if (promise.about !== undefined) add(promise.about);
      } else if (promise.type === "stays") {
        add(promise.point);
        add(promise.on);
      } else if (promise.type === "scatter") {
        for (const repeats of [promise.of, ...(promise.against === undefined ? [] : [promise.against])])
          if (repeats.type === "places")
            for (const { point, on } of repeats.places) {
              add(point);
              if (on !== undefined) add(on);
            }
      } else if (promise.type === "lands") promise.points.forEach(add);
      else if (promise.type === "travel" || promise.type === "extreme" || promise.type === "fastest" ||
        promise.type === "faces" || promise.type === "swings") add(promise.point);
      else if (promise.type === "aim") add(promise.at);
      else if (promise.type === "launch") add(promise.target);
    }
    return frames;
  }
}
