import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Touch of oneself and of others, company, shared work, grooming, beds and medical care. */
export const socialTopicFeatures: readonly MotionTopicFamily[] = [
  ["self", async () => (await import("../selfFeatures")).selfFeatures()],
  ["affection", async () => (await import("../affectionFeatures")).affectionFeatures()],
  ["clinch", async () => (await import("../clinchFeatures")).clinchFeatures()],
  ["evade", async () => (await import("../evadeFeatures")).evadeFeatures()],
  ["grooming", async () => (await import("../groomingFeatures")).groomingFeatures()],
  ["socialAct", async () => (await import("../socialActFeatures")).socialActFeatures()],
  ["collaboration", async () => (await import("../collaborationFeatures")).collaborationFeatures()],
  ["groomingTasks", async () => (await import("../groomingTasksFeatures")).groomingTasksFeatures()],
  ["medical", async () => (await import("../medicalFeatures")).medicalFeatures()],
  ["bed", async () => (await import("../bedFeatures")).bedFeatures()],
  ["adHocSurface", async () => (await import("../adHocSurfaceFeatures")).adHocSurfaceFeatures()],
  ["careTask", async () => (await import("../careTaskFeatures")).careTaskFeatures()],
];
