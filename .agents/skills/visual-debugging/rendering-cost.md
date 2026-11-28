# Rendering cost

Measure startup or compilation, motion evaluation, transform updates, drawing, capture and encoding separately at the intended resolution, asset count and motion load.

Measure deforming and rigidly moving geometry apart, because a path tracer with motion blur stores a deforming mesh's vertices at every blur step but only a rigid part's transform.

Test a lower-spec host when required or report it as untested. Record measured budgets and accepted compromises in the project's decisions.
