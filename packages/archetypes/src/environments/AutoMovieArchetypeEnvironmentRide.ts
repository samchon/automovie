import {
  type IAutoMovieModel,
  type IAutoMovieTrackPath,
  type IAutoMovieEnvironmentModule,
  type IAutoMovieTrackedRide,
} from "@automovie/interface";
import { createTrackedPath } from "./rides/internal/createTrackedPath";
import { createTrackedRide } from "./rides/internal/createTrackedRide";
import type { IAutoMovieModelPart } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieEngineMath } from "@automovie/engine";

/** Public operations for Auto Movie Environment Ride. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /**
   * Make a coarse single-seat amusement ride car with a level side threshold.
   *
   * The origin is at track height. The car faces +Z, its threshold is on +X and
   * its seat faces +Z. The body is a visual proxy with no physics or restraint
   * metadata. A production can substitute another admitted rigid carriage while
   * leaving the path unchanged.
   *
   * @param id Model identity, defaulting to coaster-car.
   * @returns A generated model with seat and boarding affordances.
   */
  export function coasterCar(id: string = "coaster-car"): IAutoMovieModel {
    function part(
      name: string,
      material: string,
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      depth: number,
    ): IAutoMovieModelPart {
      return {
        id: name,
        name: null,
        attachedBone: null,
        material,
        geometry: {
          type: "primitive",
          shape: { type: "box", width, height, depth },
        },
        transform: AutoMovieArchetypeFrame.upright({ x, y, z }),
      };
    }

    /*
     * The boarding and seating heights are the tops of the floor and cushion.
     */
    const floor: number = 0.38;
    const seat: number = floor + 0.43;
    return {
      id,
      name: "Scenic coaster car",
      origin: "generated",
      acoustic: "metal",
      asset: null,
      skeleton: null,
      body: null,
      materials: [
        {
          id: "shell",
          name: "Red shell",
          baseColor: AutoMovieEngineMath.srgbHexToLinearColor("#a52026"),
          metallic: 0.2,
          roughness: 0.45,
          opacity: 1,
          emissive: null,
          baseColorTexture: null,
        },
        {
          id: "upholstery",
          name: "Charcoal upholstery",
          baseColor: AutoMovieEngineMath.srgbHexToLinearColor("#393b43"),
          metallic: 0,
          roughness: 0.87,
          opacity: 1,
          emissive: null,
          baseColorTexture: null,
        },
      ],
      parts: [
        part("base", "shell", 0, 0.16, 0, 1.16, 0.26, 1.58),
        part("floor", "upholstery", 0, floor - 0.055, 0, 1.16, 0.11, 1.58),
        part("seat", "upholstery", -0.04, seat - 0.065, -0.2, 0.58, 0.13, 0.45),
        part("back", "upholstery", -0.04, seat + 0.19, -0.46, 0.58, 0.51, 0.13),
        part("front", "shell", 0, 0.52, 0.69, 1.16, 0.28, 0.2),
      ],
      affordances: [
        {
          id: "seat",
          kind: "seat",
          extent: null,
          frame: AutoMovieArchetypeFrame.upright({
            x: -0.04,
            y: seat,
            z: 0.025,
          }),
          width: 0.58,
          depth: 0.45,
          back: 0.445,
        },
        {
          id: "boarding",
          kind: "surface",
          extent: null,
          frame: AutoMovieArchetypeFrame.upright({
            x: 0.48,
            y: floor,
            z: 0.16,
          }),
          width: 0.2,
          depth: 0.8,
        },
      ],
    };
  }

  /**
   * Prepare a reusable banked path through XYZ waypoints.
   *
   * @param input Local waypoints, closure and optional bank and lateral input.
   * @returns Approximate arc stations and their shared rigid frame sampler.
   * @throws On malformed points or orientation, degenerate travel or distances
   *   the sampled frame cannot represent.
   */
  export function trackedPath(
    input: IAutoMovieTrackPath.IInput,
  ): IAutoMovieTrackPath.IPrepared {
    return createTrackedPath(input);
  }

  /**
   * Place a path, its moving car and its usable waiting platforms as one
   * module.
   *
   * The route's geometric clock runs in metres. The film clock linearly advances
   * through the author's distance marks, inserting a clip key wherever a rail
   * station or distance mark is reached. Both the ordinary object motion reader
   * and the rider's carrier reader can sample the returned clip with
   * `prepareBakedTransformFromClipsAt`. Between the keys, the motion uses linear
   * translation and quaternion interpolation, the same approximation in both
   * views; its centre lies on the sampled path and its border rails interpolate
   * corresponding cross sections. Named stops are static anchors. The exported
   * carrier-affordance anchors describe the initial pose.
   *
   * @param input Path, rigid car with a named threshold and rider contact, time
   *   marks, and named held stops.
   * @returns An environment module with models, set pieces, prop, support and
   *   object clip.
   * @throws On malformed timing, gauge, carrier, threshold or stop positions, or
   *   if a threshold is not level and side-aligned in its placed stop frame.
   */
  export function trackedRide(
    input: IAutoMovieTrackedRide,
  ): IAutoMovieEnvironmentModule {
    return createTrackedRide(input);
  }
}
