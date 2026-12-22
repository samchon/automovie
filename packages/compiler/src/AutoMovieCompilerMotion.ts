import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile motion in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerMotion extends AutoMovieCompilerModule implements IAutoMovieCompilerMotion {
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get inspection(): IAutoMovieCompilerMotion["inspection"] {
    return this.services.motion.inspection;
  }

  public get prepareRig(): IAutoMovieCompilerMotion["prepareRig"] {
    return this.services.motion.prepareRig;
  }

  public get preparePlayback(): IAutoMovieCompilerMotion["preparePlayback"] {
    return this.services.motion.preparePlayback;
  }

  public get expression(): IAutoMovieCompilerMotion["expression"] {
    return this.services.motion.expression;
  }

  public get visemes(): IAutoMovieCompilerMotion["visemes"] {
    return this.services.motion.visemes;
  }

  public get prepareScene(): IAutoMovieCompilerMotion["prepareScene"] {
    return this.services.motion.prepareScene;
  }

  public get water(): IAutoMovieCompilerMotion["water"] {
    return this.services.motion.water;
  }

  public get preparePool(): IAutoMovieCompilerMotion["preparePool"] {
    return this.services.motion.preparePool;
  }

  public get effects(): IAutoMovieCompilerMotion["effects"] {
    return this.services.motion.effects;
  }

  public get effect(): IAutoMovieCompilerMotion["effect"] {
    return this.services.motion.effect;
  }

  public get ballistic(): IAutoMovieCompilerMotion["ballistic"] {
    return this.services.motion.ballistic;
  }

  public get harmonicRelease(): IAutoMovieCompilerMotion["harmonicRelease"] {
    return this.services.motion.harmonicRelease;
  }

  public get prepareEntityDraw(): IAutoMovieCompilerMotion["prepareEntityDraw"] {
    return this.services.motion.prepareEntityDraw;
  }

  public get certifyTrackClearance(): IAutoMovieCompilerMotion["certifyTrackClearance"] {
    return this.services.motion.certifyTrackClearance;
  }

  public get prepareClothExchange(): IAutoMovieCompilerMotion["prepareClothExchange"] {
    return this.services.motion.prepareClothExchange;
  }

  public get prepareGarmentInspection(): IAutoMovieCompilerMotion["prepareGarmentInspection"] {
    return this.services.motion.prepareGarmentInspection;
  }

  public get freeFallTime(): IAutoMovieCompilerMotion["freeFallTime"] {
    return this.services.motion.freeFallTime;
  }

  public get pinStance(): IAutoMovieCompilerMotion["pinStance"] {
    return this.services.motion.pinStance;
  }

  public get validatePose(): IAutoMovieCompilerMotion["validatePose"] {
    return this.services.motion.validatePose;
  }

  public get fitStanding(): IAutoMovieCompilerMotion["fitStanding"] {
    return this.services.motion.fitStanding;
  }

  public get prepareClip(): IAutoMovieCompilerMotion["prepareClip"] {
    return this.services.motion.prepareClip;
  }

  public get gait(): IAutoMovieCompilerMotion["gait"] {
    return this.services.motion.gait;
  }

  public get adopt(): IAutoMovieCompilerMotion["adopt"] {
    return this.services.motion.adopt;
  }

  public get retarget(): IAutoMovieCompilerMotion["retarget"] {
    return this.services.motion.retarget;
  }

  public get program(): IAutoMovieCompilerMotion["program"] {
    return this.services.motion.program;
  }

  public get extent(): IAutoMovieCompilerMotion["extent"] {
    return this.services.motion.extent;
  }

  public get instant(): IAutoMovieCompilerMotion["instant"] {
    return this.services.motion.instant;
  }

  public get prepare(): IAutoMovieCompilerMotion["prepare"] {
    return this.services.motion.prepare;
  }

  public get branch(): IAutoMovieCompilerMotion["branch"] {
    return this.services.motion.branch;
  }

  public get diagnose(): IAutoMovieCompilerMotion["diagnose"] {
    return this.services.motion.diagnose;
  }

  public get frame(): IAutoMovieCompilerMotion["frame"] {
    return this.services.motion.frame;
  }

  public get judge(): IAutoMovieCompilerMotion["judge"] {
    return this.services.motion.judge;
  }

  public get continuity(): IAutoMovieCompilerMotion["continuity"] {
    return this.services.motion.continuity;
  }

  public get humanVerdicts(): IAutoMovieCompilerMotion["humanVerdicts"] {
    return this.services.motion.humanVerdicts;
  }

  public get humanInspection(): IAutoMovieCompilerMotion["humanInspection"] {
    return this.services.motion.humanInspection;
  }

  public get penetration(): IAutoMovieCompilerMotion["penetration"] {
    return this.services.motion.penetration;
  }

  public get rigidGap(): IAutoMovieCompilerMotion["rigidGap"] {
    return this.services.motion.rigidGap;
  }

  public get release(): IAutoMovieCompilerMotion["release"] {
    return this.services.motion.release;
  }

  public get dispersion(): IAutoMovieCompilerMotion["dispersion"] {
    return this.services.motion.dispersion;
  }

  public get compareFrames(): IAutoMovieCompilerMotion["compareFrames"] {
    return this.services.motion.compareFrames;
  }

  public get distancePeaks(): IAutoMovieCompilerMotion["distancePeaks"] {
    return this.services.motion.distancePeaks;
  }

  public get peakSpeed(): IAutoMovieCompilerMotion["peakSpeed"] {
    return this.services.motion.peakSpeed;
  }

  public get powerGrip(): IAutoMovieCompilerMotion["powerGrip"] {
    return this.services.motion.powerGrip;
  }

  public get boneExtent(): IAutoMovieCompilerMotion["boneExtent"] {
    return this.services.motion.boneExtent;
  }

  public get plantPeaks(): IAutoMovieCompilerMotion["plantPeaks"] {
    return this.services.motion.plantPeaks;
  }

  public get stepOver(): IAutoMovieCompilerMotion["stepOver"] {
    return this.services.motion.stepOver;
  }

  public get stabilityMargin(): IAutoMovieCompilerMotion["stabilityMargin"] {
    return this.services.motion.stabilityMargin;
  }

  public get rangePeak(): IAutoMovieCompilerMotion["rangePeak"] {
    return this.services.motion.rangePeak;
  }

  public get garment(): IAutoMovieCompilerMotion["garment"] {
    return this.services.motion.garment;
  }

  public get audit(): IAutoMovieCompilerMotion["audit"] {
    return this.services.motion.audit;
  }

  public get playbackWindow(): IAutoMovieCompilerMotion["playbackWindow"] {
    return this.services.motion.playbackWindow;
  }

  public get shapeWindow(): IAutoMovieCompilerMotion["shapeWindow"] {
    return this.services.motion.shapeWindow;
  }

  public get boundWindow(): IAutoMovieCompilerMotion["boundWindow"] {
    return this.services.motion.boundWindow;
  }

  public get eventWindow(): IAutoMovieCompilerMotion["eventWindow"] {
    return this.services.motion.eventWindow;
  }

  public get inspect(): IAutoMovieCompilerMotion["inspect"] {
    return this.services.motion.inspect;
  }

  public get record(): IAutoMovieCompilerMotion["record"] {
    return this.services.motion.record;
  }

  public get simulate(): IAutoMovieCompilerMotion["simulate"] {
    return this.services.motion.simulate;
  }

  public get encodeSimulation(): IAutoMovieCompilerMotion["encodeSimulation"] {
    return this.services.motion.encodeSimulation;
  }

  public get decodeSimulation(): IAutoMovieCompilerMotion["decodeSimulation"] {
    return this.services.motion.decodeSimulation;
  }

  public get replay(): IAutoMovieCompilerMotion["replay"] {
    return this.services.motion.replay;
  }
}
