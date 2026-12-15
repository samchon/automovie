# Diffusion workflow

Take performance from the motion hint and appearance from references and prompts. Generate commissioned sound only when supported.

## Model and inputs

Choose the [endpoint](models.md#choose-an-endpoint) before programming controls it must accept. Identify any required cue it has yet to demonstrate.

## Prerequisites

Work from the accepted screenplay revision required by its [route](../../story/workflow/routes.md#completion). Clear [segment review](../../motion/segment-review.md) for the submitted hint interval.

## Steps

### Prepare the shared inputs

Write the [shared description](prompts.md#shared-description). Prepare the [canon references](../../image/canon-references.md) the endpoint accepts.

### Prepare a request

1. Plan the [interval, cue coverage and inputs](requests.md).
2. Prepare the [hint](hints.md), including required shot frames and controls.
3. Choose how to supply the commissioned [sound](../../audio/generated-sound.md).
4. Write the [prompt](prompts.md) and complete the request record.

### Generate and finish

For an unproven cue, [try a representative shot](generation.md#first-path) before preparing the rest. Use the result to set the detail subsequent hints need.

[Submit](generation.md#submission) requests and [inspect](generation.md#inspection-and-choice) takes before [finishing](finishing.md).
