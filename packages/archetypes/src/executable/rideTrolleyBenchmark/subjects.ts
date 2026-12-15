import { subjects as archetypeSubjects } from "../subjects";

type ISubject = ReturnType<typeof archetypeSubjects>[string];
type IScene = Awaited<ReturnType<ISubject["create"]>>;

const START: number = 2;
const END: number = 3;

/** Expose the same one-second trolley interval for opaque and alpha publication. */
export function subjects(): Readonly<Record<string, ISubject>> {
  return { "ride-trolley": { create } };
}

/** Keep the stock camera framed over the entire ride. */
async function create(): Promise<IScene> {
  const trolley: ISubject | undefined = archetypeSubjects()["ride-trolley"];
  if (trolley === undefined)
    throw new Error("The stock ride-trolley subject is missing");
  const ride: IScene = await trolley.create();
  if (ride.durationSeconds < END) {
    ride.dispose();
    throw new Error(
      "The stock ride-trolley subject ends before the benchmark window",
    );
  }
  return {
    scene: ride.scene,
    camera: ride.camera,
    durationSeconds: END - START,
    fps: ride.fps,
    width: ride.width,
    height: ride.height,
    seek: (seconds: number): Promise<void> => ride.seek(START + seconds),
    dispose: (): void => ride.dispose(),
  };
}
