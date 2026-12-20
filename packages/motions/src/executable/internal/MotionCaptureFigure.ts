import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
} from "@automovie/interface";
import { AutoMovieRenderHumanPolygon } from "@automovie/render";
import * as THREE from "three";

import type { IMotionCaptureProps } from "./IMotionCaptureProps";

/** Draw the compiler's posed polygon under the Human-to-world basis change. */
export class MotionCaptureFigure {
  /*
   * The figure root, in the canonical world.
   */
  public readonly object: THREE.Group;

  private readonly drawing: AutoMovieRenderHumanPolygon.IDrawing;

  public constructor(body: IMotionCaptureProps.IBody, color?: number) {
    const bones: IAutoMovieHumanBindBone[] = [...body.bones];
    this.drawing = AutoMovieRenderHumanPolygon.build(
      {
        bones,
        posed: bones.map(
          (bone: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({
            bone: bone.bone,
            position: { x: bone.position[0], y: bone.position[1], z: bone.position[2] },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          }),
        ),
      },
      {
        profile: body.profile,
        ...(color === undefined
          ? {}
          : {
              partColors: Object.fromEntries(
                bones.map((bone: IAutoMovieHumanBindBone): [string, number] => [
                  bone.bone,
                  color,
                ]),
              ),
            }),
      },
    );
    this.object = new THREE.Group();
    this.object.matrixAutoUpdate = false;
    // Human +X points forward and +Z left. The reader already applied spawn and root.
    this.object.matrix.set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    this.object.add(this.drawing.object);
  }

  /** Select an existing sample without evaluating a second skeleton. */
  public prepare(samples: readonly IMotionCaptureProps.IPose[]): (index: number) => void {
    return (index: number): void => {
      this.drawing.setPose(samples[index]!);
      this.object.updateMatrixWorld(true);
    };
  }

  /*
   * Release the drawing.
   */
  public dispose(): void {
    this.drawing.dispose();
  }
}
