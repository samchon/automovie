import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile film in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerFilm
  extends AutoMovieCompilerModule
  implements IAutoMovieCompilerFilm
{
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get attention(): IAutoMovieCompilerFilm["attention"] {
    return this.services.film.attention;
  }

  public get inventory(): IAutoMovieCompilerFilm["inventory"] {
    return this.services.film.inventory;
  }

  public get clock(): IAutoMovieCompilerFilm["clock"] {
    return this.services.film.clock;
  }

  public get lighting(): IAutoMovieCompilerFilm["lighting"] {
    return this.services.film.lighting;
  }

  public get buildup(): IAutoMovieCompilerFilm["buildup"] {
    return this.services.film.buildup;
  }

  public get boundary(): IAutoMovieCompilerFilm["boundary"] {
    return this.services.film.boundary;
  }

  public get crop(): IAutoMovieCompilerFilm["crop"] {
    return this.services.film.crop;
  }

  public get pinhole(): IAutoMovieCompilerFilm["pinhole"] {
    return this.services.film.pinhole;
  }

  public get keypoints(): IAutoMovieCompilerFilm["keypoints"] {
    return this.services.film.keypoints;
  }

  public get occlusion(): IAutoMovieCompilerFilm["occlusion"] {
    return this.services.film.occlusion;
  }

  public get display(): IAutoMovieCompilerFilm["display"] {
    return this.services.film.display;
  }

  public get layout(): IAutoMovieCompilerFilm["layout"] {
    return this.services.film.layout;
  }

  public get view(): IAutoMovieCompilerFilm["view"] {
    return this.services.film.view;
  }

  public get prepare(): IAutoMovieCompilerFilm["prepare"] {
    return this.services.film.prepare;
  }

  public get schedule(): IAutoMovieCompilerFilm["schedule"] {
    return this.services.film.schedule;
  }

  public get events(): IAutoMovieCompilerFilm["events"] {
    return this.services.film.events;
  }

  public get sound(): IAutoMovieCompilerFilm["sound"] {
    return this.services.film.sound;
  }

  public get playback(): IAutoMovieCompilerFilm["playback"] {
    return this.services.film.playback;
  }

  public get audioStarts(): IAutoMovieCompilerFilm["audioStarts"] {
    return this.services.film.audioStarts;
  }

  public get inspect(): IAutoMovieCompilerFilm["inspect"] {
    return this.services.film.inspect;
  }

  public get anchor(): IAutoMovieCompilerFilm["anchor"] {
    return this.services.film.anchor;
  }

  public get save(): IAutoMovieCompilerFilm["save"] {
    return this.services.film.save;
  }

  public get readTake(): IAutoMovieCompilerFilm["readTake"] {
    return this.services.film.readTake;
  }

  public get admit(): IAutoMovieCompilerFilm["admit"] {
    return this.services.film.admit;
  }

  public get branch(): IAutoMovieCompilerFilm["branch"] {
    return this.services.film.branch;
  }

  public get planDelivery(): IAutoMovieCompilerFilm["planDelivery"] {
    return this.services.film.planDelivery;
  }

  public get assessDelivery(): IAutoMovieCompilerFilm["assessDelivery"] {
    return this.services.film.assessDelivery;
  }

  public get admitDelivery(): IAutoMovieCompilerFilm["admitDelivery"] {
    return this.services.film.admitDelivery;
  }
}
