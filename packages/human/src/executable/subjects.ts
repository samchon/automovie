import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieMark,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";
import * as THREE from "three";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import type { IHumanContactSource } from "../internal/self-contact/IHumanContactSource";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { F_AVERAGE_PARAMETERS } from "./F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "./M_AVERAGE_PARAMETERS";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";
import { AutoMovieHumanCaptureFigure } from "./capture/AutoMovieHumanCaptureFigure";
import { AutoMovieHumanCaptureSubject } from "./capture/AutoMovieHumanCaptureSubject";
import { AutoMovieHumanCaptureSubjects } from "./capture/AutoMovieHumanCaptureSubjects";
import { HUMAN_CAPTURE_RASTER as RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
import type { IHumanCaptureSkinFallback } from "./capture/IHumanCaptureSkinFallback";
import { editNativeSections } from "./capture/editNativeSections";
import { handSourceFigure } from "./capture/handSourceFigure";
import { humanCaptureSphereDistance } from "./capture/humanCaptureSphereDistance";
import { nativeCapture } from "./capture/nativeCapture";
import { bindRegisteredHumanSkin } from "../internal/skin-rig/bindRegisteredHumanSkin";
import { loadHumanCaptureSkin } from "./capture/loadHumanCaptureSkin";
import { readHumanCapturePerson } from "./capture/readHumanCapturePerson";
import { registeredCaptureFigure } from "./capture/registeredCaptureFigure";
import { constructHumanSkinArchiveInputs } from "./constructHumanSkinArchiveInputs";
import { createHumanCommissionedSubject } from "./createHumanCommissionedSubject";
import { humanCaptureSkinSpec } from "./humanCaptureSkinSpec";

/*
 * The Human figure as the subjects a draw-only page offers: every person the
 * package defines, by name, in each pose it is drawn in, for
 * `automovie capture --module src/executable/subjects.ts` and the inspector.
 *
 * `f1` draws the static reference realization. `f1@conic-inputs` reads
 * the authored sections before conversion to view lofts. `f1@loft-grid`
 * draws every sampled ring and longitudinal rail. `f1@report`
 * presents body poses, hand details and facial expressions.
 * `f1@underwear` and `f1-registered@underwear` draw a fitted sports set in
 * neutral, seated and sprint poses. Use the beauty pass for garment colour.
 * Each posed subject binds
 * its skin once. `f1@pose-matrix` and `f1@pose-closeups` use the driven
 * body for the ROM sweep and joint close-ups. `f1@pose-matrix-corrective`
 * is the earlier rig's DQ baseline for `f1@pose-matrix-lbs` and
 * `f1@pose-matrix-nocorrective`. `f1@body-matrix` and `f1@body-closeups` seek the
 * same way across the whole-body comparison (#5118) that
 * `listHumanCaptureBodyFrames` lists, one frame per second. Whole-body
 * views use a fixed distance that includes raised hands. Each closeup
 * follows its region's bone at that region's distance.
 * `f1@expression-matrix` draws each facial channel and preset, partial
 * strengths and combinations of emotion, blink and gaze. `f1@mouth-matrix`
 * covers the jaw and tongue ranges. `f1@combined-matrix` combines body poses,
 * facial actions and dialogue. `f1@tongue-matrix` shows the tongue at rest and
 * each field at its extremes with `jawOpen` at 0.8 (#5090). Press has
 * only a positive extreme. Both the front and upper cameras follow the
 * tongue blade. `f1@contact-matrix` seeks across the poses of
 * the skin's self-contact (#5093) that `listHumanCaptureContactPoses` lists,
 * marking each pose's crossing triangles and reporting its region pairs.
 * `f1@contact-matrix-before` draws the same poses without skin contact.
 * `f1@viseme-matrix` draws each viseme and a spoken phrase (#5092).
 * `f1@hair-matrix` compares scalp coverage, tints and brows on the same head.
 *
 * With explicit human parameters, `human@registered` draws the neutral
 * construction. `human@registered-cage` draws its subdivision surface
 * with the same bind. `human@registered-inputs` also reads its actual section
 * records and bind paths for the curve/section and bind marks.
 *
 * `f-average` and `m-average` are generated from parameters alone and draw
 * their delivered skin in `dressed`, `hair-matrix`, `lash-matrix` and
 * `blink-matrix`. The latter shares the reference's five face views at
 * each quarter of bilateral closure, starting at neutral.
 * `lash-matrix` measures each drawn lash on the posed lids through blinking,
 * gaze and a turned head. Their `hand-sources` views draw both arms and
 * each digit before joining, with the original sections under `curve/section`.
 */
export function subjects(props?: unknown): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  // A commissioned subject has its own namespace. It must never resolve a
  // reference person, even when admission or construction fails.
  if (
    typeof props === "object" &&
    props !== null &&
    Object.hasOwn(props, "human")
  ) {
    const { human } = props as { human: unknown };
    const admission = AutoMovieHumanParameters.decode(
      JSON.stringify(human),
      "auto",
    );
    if (!admission.success)
      throw new Error("Invalid capture parameters.", { cause: admission.errors });
    return {
      ...commission("human", admission.value.parameters),
      "human@registered": {
        create: async () => neutralScene(registeredCaptureFigure(admission.value, false)),
      },
      "human@registered-cage": {
        create: async () => neutralScene(registeredCaptureFigure(admission.value, false, "cage")),
      },
      "human@registered-inputs": {
        create: async () => neutralScene(registeredCaptureFigure(admission.value, true)),
      },
    };
  }
  const native = (person: string) => nativeCapture(person, (reference) => {
    const { forearmMm: forearm, sections } = (props ?? {}) as { forearmMm?: unknown; sections?: unknown };
    const fields = sections === undefined ? reference : editNativeSections(reference, sections);
    if (forearm === undefined) return fields;
    if (typeof forearm !== "number" || !Number.isFinite(forearm) || forearm <= 0)
      throw new Error("Expected a positive forearm length in millimetres.");
    return { ...fields, lengths: { ...fields.lengths, forearm } };
  });
  return {
    "f1-registered": {
      create: async () => neutralScene(native("f1-registered").figure()),
    },
    "f1-registered@inputs": {
      create: async () => neutralScene(native("f1-registered").inputs()),
    },
    ...Object.fromEntries(
      [
        "body-matrix", "abduction", "arm-closeups", "leg-closeups", "hip-flexion", "underwear",
        "hair-matrix", "blink-matrix", "expression-matrix", "mouth-matrix",
      ].map(
        (pose: string): [string, IAutoMovieRenderDrawSubject] => [
          `f1-registered@${pose}`,
          {
            create: async (): Promise<IAutoMovieRenderDrawScene> => {
              const person: string = "f1-registered";
              const construction = native(person).construct();
              const { prepared }: ReturnType<typeof bindRegisteredHumanSkin> =
                bindRegisteredHumanSkin(construction, person);
              return buildPreparedPoseMatrix(person, pose, prepared, () => {}, {
                bitragionMm: construction.frames.get("head")!.origin,
              });
            },
          },
        ],
      ),
    ),
    ...Object.fromEntries(
      AutoMovieHumanCaptureSubjects.list().map(
        (name: string): [string, IAutoMovieRenderDrawSubject] => [
          name,
          { create: (): Promise<IAutoMovieRenderDrawScene> => build(name) },
        ],
      ),
    ),
    ...commission("f-average", F_AVERAGE_PARAMETERS),
    ...commission("m-average", M_AVERAGE_PARAMETERS),
    "f-average@hand-sources": {
      create: async () => neutralScene(handSourceFigure("f-average", F_AVERAGE_PARAMETERS)),
    },
    "m-average@hand-sources": {
      create: async () => neutralScene(handSourceFigure("m-average", M_AVERAGE_PARAMETERS)),
    },
    "f-average@hand-joined": {
      create: async () => neutralScene(handSourceFigure("f-average", F_AVERAGE_PARAMETERS, true)),
    },
    "m-average@hand-joined": {
      create: async () => neutralScene(handSourceFigure("m-average", M_AVERAGE_PARAMETERS, true)),
    },
  };
}

/** The matrices a figure generated from parameters alone can be drawn in. */
function commission(
  person: string,
  parameters: Readonly<IAutoMovieHumanParameters>,
): Record<string, IAutoMovieRenderDrawSubject> {
  return Object.fromEntries(
    (["dressed", "hair-matrix", "lash-matrix", "blink-matrix"] as const).map(
      (pose): [string, IAutoMovieRenderDrawSubject] => [
        `${person}@${pose}`,
        createHumanCommissionedSubject(person, pose, parameters),
      ],
    ),
  );
}

/**
 * Start the skin load from its pre-realization spec alone, so a warm cache
 * hit runs no construction or realization in the page at all.
 */
function loadMatrixInputs(
  person: string,
  pose: string,
  phase: (name: string) => void,
  inspect?: (source: IHumanContactSource) => void,
): Promise<IAutoMovieHumanPreparedSkin> {
  return loadHumanCaptureSkin(humanCaptureSkinSpec(person, pose), {
    entry: "src/executable/prepareHumanSkinArchive.ts",
    inspect,
    fallback: (
      captured: IHumanSkinPreparationSpec,
      onMesh?: IAutoMovieConstructionRealization.IProps["onMesh"],
    ): IHumanCaptureSkinFallback => constructSkinInputs(captured, phase, onMesh),
  });
}

/** Realize the body and pieces once, when only the page itself can prepare. */
function constructSkinInputs(
  spec: IHumanSkinPreparationSpec,
  phase: (name: string) => void,
  onMesh?: IAutoMovieConstructionRealization.IProps["onMesh"],
): IHumanCaptureSkinFallback {
  return constructHumanSkinArchiveInputs(
    readHumanCapturePerson(spec.revision).assembly,
    spec,
    {
      phase,
      onMesh,
      onStage: (stage: IAutoMovieHumanSkinPreparationStage): void =>
        console.info("human.skin.stage " + JSON.stringify(stage)),
    },
  );
}

async function buildPoseMatrix(
  person: string,
  pose: string,
): Promise<IAutoMovieRenderDrawScene> {
  const start: number = performance.now();
  // A warm cache load runs no realization at all; a cold one realizes inside
  // the loader's fallback. Mark phase entry so a timeout still identifies
  // the last operation that started.
  function phase(name: string): void {
    console.info("human.skin.stage " + JSON.stringify({
      phase: name,
      subjectElapsedMs: performance.now() - start,
    }));
  }
  let source: IHumanContactSource | undefined;
  const prepared: IAutoMovieHumanPreparedSkin = await loadMatrixInputs(
    person,
    pose,
    phase,
    pose === "contact-matrix" || pose === "contact-matrix-before"
      ? (live: IHumanContactSource): void => {
          source = live;
        }
      : undefined,
  );
  return buildPreparedPoseMatrix(person, pose, prepared, phase, { source });
}

async function build(name: string): Promise<IAutoMovieRenderDrawScene> {
  const resolved: ReturnType<typeof AutoMovieHumanCaptureSubject.resolve> =
    AutoMovieHumanCaptureSubject.resolve({ name });
  if (
    resolved.pose !== "reference" &&
    resolved.pose !== "conic-inputs" &&
    resolved.pose !== "loft-grid"
  )
    return buildPoseMatrix(resolved.person, resolved.pose);

  const built: ReturnType<typeof AutoMovieHumanCaptureFigure.build> =
    AutoMovieHumanCaptureFigure.build({ name });
  if (!built.success) for (const error of built.errors) console.error(error);
  for (const warning of built.warnings ?? []) console.warn(warning);
  return neutralScene(built.value);
}

function neutralScene(
  figure: AutoMovieHumanCaptureFigure.IOutput,
): IAutoMovieRenderDrawScene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1.5, 3, 2.5);
  scene.add(key, key.target, figure.object);

  const box: THREE.Box3 = new THREE.Box3().setFromObject(figure.object);
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const size: number = box.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );
  camera.position
    .copy(centre)
    .add(
      new THREE.Vector3(0.6, 0.1, 1)
        .normalize()
        .multiplyScalar(humanCaptureSphereDistance(size / 2)),
    );
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / 30,
    fps: 30,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => figure.marks,
    seek: async (): Promise<void> => {},
    dispose: (): void => figure.dispose(),
  };
}
